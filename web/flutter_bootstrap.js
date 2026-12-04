{{flutter_js}}
{{flutter_build_config}}

(() => {
  const startup = globalThis.cermatifyStartup;
  const entrypoints = (_flutter.buildConfig?.builds ?? [])
    .map((build) => new URL(build.mainJsPath ?? 'main.dart.js', document.baseURI).href);

  // Flutter 3.44's CanvasKit glue can leave initialization pending when its
  // streamed Wasm compilation fails. Observe only the renderer's own promises;
  // keep the original requests, response bodies and promise results unchanged.
  const originalFetch = globalThis.fetch;
  const originalCompileStreaming = WebAssembly.compileStreaming;
  const rendererRequests = new WeakSet();
  let observing = true;
  const isRenderer = (resource) => {
    try {
      const url = new URL(resource instanceof Request ? resource.url : resource, document.baseURI);
      return url.origin === 'https://www.gstatic.com' &&
        url.pathname.startsWith('/flutter-canvaskit/') &&
        url.pathname.endsWith('/canvaskit.wasm');
    } catch (_) {
      return false;
    }
  };
  function startupFetch(...args) {
    const pending = Reflect.apply(originalFetch, this, args);
    if (observing && isRenderer(args[0])) {
      rendererRequests.add(pending);
      pending.then((response) => { if (!response.ok) startup?.fail(); }, () => startup?.fail());
    }
    return pending;
  }
  function startupCompileStreaming(...args) {
    const pending = Reflect.apply(originalCompileStreaming, this, args);
    if (observing && rendererRequests.has(args[0])) pending.catch(() => startup?.fail());
    return pending;
  }
  globalThis.fetch = startupFetch;
  if (typeof originalCompileStreaming === 'function') WebAssembly.compileStreaming = startupCompileStreaming;

  // In Flutter 3.44 the callback loader does not reject when the main script
  // fails. Capture that resource failure without treating optional images or
  // browser-extension errors as application-startup failures.
  const scriptFailed = (event) => {
    if (event.target instanceof HTMLScriptElement && entrypoints.includes(event.target.src)) {
      startup?.fail();
    }
  };
  // FlutterFire dynamically imports its SDK. If an import fails before Dart
  // initialization completes, the SDK callback can remain pending. Handle only
  // failures from these critical dependencies, not unrelated page promises.
  const dependencyFailed = (event) => {
    const message = event.reason?.message;
    const stack = event.reason?.stack;
    const details = [message, stack].filter(value => typeof value === 'string').join('\n');
    if (/https:\/\/www\.gstatic\.com\/(firebasejs|flutter-canvaskit)\//.test(details)) {
      startup?.fail();
    }
  };
  window.addEventListener('error', scriptFailed, true);
  window.addEventListener('unhandledrejection', dependencyFailed);
  const cleanup = () => {
    observing = false;
    if (globalThis.fetch === startupFetch) globalThis.fetch = originalFetch;
    if (WebAssembly.compileStreaming === startupCompileStreaming) WebAssembly.compileStreaming = originalCompileStreaming;
    window.removeEventListener('error', scriptFailed, true);
    window.removeEventListener('unhandledrejection', dependencyFailed);
    window.removeEventListener('flutter-first-frame', cleanup);
    window.removeEventListener('cermatify-startup-failed', cleanup);
  };
  window.addEventListener('flutter-first-frame', cleanup, { once: true });
  window.addEventListener('cermatify-startup-failed', cleanup, { once: true });

  _flutter.loader.load({
    onEntrypointLoaded: async (engineInitializer) => {
      try {
        startup?.phase('engine');
        const appRunner = await engineInitializer.initializeEngine();
        startup?.phase('services');
        await appRunner.runApp();
      } catch (error) {
        console.error('Cermatify: inisialisasi tampilan web gagal.', error);
        startup?.fail();
      }
    },
  }).catch((error) => {
    console.error('Cermatify: pemuatan aplikasi web gagal.', error);
    startup?.fail();
  });
})();

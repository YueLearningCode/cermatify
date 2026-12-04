import 'dart:js_interop';

@JS('globalThis.cermatifyStartup')
external _StartupController? get _startup;

extension type _StartupController(JSObject _) implements JSObject {
  external void phase(JSString phase);
  external void fail();
}

void reportWebStartupPhase(String phase) {
  _startup?.phase(phase.toJS);
}

void reportWebStartupFailure() {
  _startup?.fail();
}

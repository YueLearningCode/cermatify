// Two explicit development origins: static preview and the VS Code debugger.
// The server is still loopback-only and accepts demo-project Firebase tokens.
export const localAttachmentOrigins = new Set([
  'http://localhost:51834',
  'http://localhost:51835',
]);

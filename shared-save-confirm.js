// One attempt object per open form. A timed-out write keeps the same document ID
// and the same in-flight promise, so retry cannot create a second record.
export function confirmServerSave(attempt, operation, timeout = 16000) {
  if (!attempt.pending) {
    attempt.pending = Promise.resolve().then(operation);
    attempt.pending.catch(() => { attempt.pending = null; });
  }
  let timer;
  const warning = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const e = new Error("The server has not confirmed this save. Keep the form open, check your connection, then tap Retry to check the same save.");
      e.code = "offline-pending";
      reject(e);
    }, timeout);
  });
  return Promise.race([attempt.pending, warning]).finally(() => clearTimeout(timer));
}

// Lightweight asynchronous FIFO job queue with retry-once and error isolation.
// Offloads secondary work (cache writes, non-critical logging) off the HTTP response path.
class JobQueue {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.completed = 0;
    this.failed = 0;
  }

  enqueue(name, taskFn) {
    this.queue.push({ name, taskFn, attempts: 0 });
    this._schedule();
  }

  _schedule() {
    if (this.processing || this.queue.length === 0) return;
    this.processing = true;
    setImmediate(() => this._drain());
  }

  async _drain() {
    while (this.queue.length > 0) {
      const job = this.queue.shift();
      job.attempts += 1;
      try {
        await job.taskFn();
        this.completed += 1;
      } catch (err) {
        if (job.attempts < 2) {
          this.queue.push(job);
        } else {
          this.failed += 1;
          if (process.env.NODE_ENV !== 'test') {
            console.warn(`[JobQueue] Job "${job.name}" failed after retry:`, err.message);
          }
        }
      }
    }
    this.processing = false;
  }

  stats() {
    return {
      pending: this.queue.length,
      processing: this.processing,
      completed: this.completed,
      failed: this.failed,
    };
  }
}

const jobQueue = new JobQueue();

module.exports = { JobQueue, jobQueue };

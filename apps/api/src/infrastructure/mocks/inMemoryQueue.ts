import { randomUUID } from 'crypto';

export interface MockJob<T> {
    id: string;
    name: string;
    data: T;
    state: 'waiting' | 'active' | 'completed' | 'failed';
    failedReason?: string;
}

export type MockProcessor<T> = (job: MockJob<T>) => Promise<void>;

export interface InMemoryQueue<T> {
    add(name: string, data: T): Promise<{ id: string }>;
    getJob(jobId: string): Promise<
        | {
              id: string;
              data: T;
              failedReason: string | undefined;
              getState(): Promise<string>;
          }
        | undefined
    >;
    registerProcessor(processor: MockProcessor<T>): void;
}

export const createInMemoryQueue = <T>(queueName: string): InMemoryQueue<T> => {
    const jobs = new Map<string, MockJob<T>>();
    let processor: MockProcessor<T> | null = null;

    return {
        registerProcessor(fn: MockProcessor<T>) {
            processor = fn;
        },

        async add(name: string, data: T) {
            const id = randomUUID();
            const job: MockJob<T> = { id, name, data, state: 'waiting' };
            jobs.set(id, job);

            if (processor) {
                const fn = processor;
                Promise.resolve().then(async () => {
                    job.state = 'active';
                    try {
                        await fn(job);
                        job.state = 'completed';
                    } catch (err) {
                        job.state = 'failed';
                        job.failedReason = err instanceof Error ? err.message : String(err);
                        console.error(`[InMemoryQueue:${queueName}] job ${id} failed:`, job.failedReason);
                    }
                });
            }

            return { id };
        },

        async getJob(jobId: string) {
            const job = jobs.get(jobId);
            if (!job) return undefined;
            return {
                id: job.id,
                data: job.data,
                failedReason: job.failedReason,
                async getState() {
                    return job.state;
                }
            };
        }
    };
};

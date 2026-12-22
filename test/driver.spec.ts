import 'jasmine';
import * as mssql from 'mssql';
import { MsSqlDriver } from '../src/driver';

describe('MsSqlDriver', () => {
	const sql = 'INSERT INTO [example] ([value]) VALUES (@p1)';
	const params = [1];
	const statement: {
		prepare(sql?: string): Promise<void>;
		execute(values: object): Promise<{ recordsets: unknown }>;
		unprepare(): Promise<void>;
	} = mssql.PreparedStatement.prototype;

	it('preserves preparation errors without unpreparing', async () => {
		const driver = new MsSqlDriver();
		const error = new Error('Statement(s) could not be prepared.');
		const prepare = spyOn(statement, 'prepare')
			.and.rejectWith(error);
		const execute = spyOn(statement, 'execute');
		const unprepare = spyOn(statement, 'unprepare');

		await expectAsync(driver.query({ sql, params }))
			.toBeRejectedWith(error);

		expect(prepare).toHaveBeenCalledOnceWith(sql);
		expect(execute).not.toHaveBeenCalled();
		expect(unprepare).not.toHaveBeenCalled();
		expect(error.message).toContain(JSON.stringify({ sql, params }));
	});

	it('unprepares after execution succeeds', async () => {
		const driver = new MsSqlDriver();
		spyOn(statement, 'prepare').and.resolveTo();
		spyOn(statement, 'execute').and.resolveTo({
			recordsets: [[{ id: 1 }]],
		});
		const unprepare = spyOn(statement, 'unprepare')
			.and.resolveTo();

		const result = await driver.query({ sql, params });

		expect(result).toEqual({ results: [{ id: 1 }] });
		expect(unprepare).toHaveBeenCalledTimes(1);
	});

	it('unprepares and preserves an execution error', async () => {
		const driver = new MsSqlDriver();
		const error = new Error('Execution failed');
		spyOn(statement, 'prepare').and.resolveTo();
		spyOn(statement, 'execute')
			.and.rejectWith(error);
		const unprepare = spyOn(statement, 'unprepare')
			.and.resolveTo();

		await expectAsync(driver.query({ sql, params }))
			.toBeRejectedWith(error);

		expect(unprepare).toHaveBeenCalledTimes(1);
	});

	it('reports cleanup errors when execution also fails', async () => {
		const driver = new MsSqlDriver();
		const error = new Error('Execution failed');
		const cleanupError = new Error('Cleanup failed');
		spyOn(statement, 'prepare').and.resolveTo();
		spyOn(statement, 'execute')
			.and.rejectWith(error);
		spyOn(statement, 'unprepare')
			.and.rejectWith(cleanupError);

		const failure = await driver.query({ sql, params }).catch((e) => e);

		expect(failure instanceof AggregateError).toBeTrue();
		expect(failure.errors).toEqual([error, cleanupError]);
		expect(failure.message).toContain(error.message);
	});
});

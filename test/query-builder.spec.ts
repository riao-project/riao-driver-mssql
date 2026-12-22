import 'jasmine';
import { QueryRepository } from '@riao/dbal';
import { MsSqlDriver } from '../src/driver';
import { MsSqlQueryBuilder } from '../src/query-builder';

describe('MsSqlQueryBuilder', () => {
	describe('insert', () => {
		it('omits OUTPUT when no primary key is provided', () => {
			const builder = new MsSqlQueryBuilder();
			builder.insert({
				table: 'example',
				records: { value: 1 },
			});

			const { sql } = builder.toDatabaseQuery();

			expect(sql).not.toContain('OUTPUT');
			expect(sql).toContain('INSERT INTO [example]');
		});

		it('omits OUTPUT when insertOne suppresses the return ID', async () => {
			const driver = new MsSqlDriver();
			const query = spyOn(driver, 'query').and.resolveTo({ results: [] });
			const repo = new QueryRepository({
				table: 'example',
				queryBuilderType: MsSqlQueryBuilder,
			});
			repo.init({ driver });

			const result = await repo.insertOne({
				record: { value: 1 },
				primaryKey: 'id',
				ignoreReturnId: true,
			});

			expect(query).toHaveBeenCalledOnceWith(
				jasmine.objectContaining({
					sql: jasmine.stringMatching(
						/^INSERT INTO \[example\] \(\[value\]\) VALUES /
					),
				})
			);
			expect(result).toEqual({});
		});

		it('uses OUTPUT when a primary key is requested', () => {
			const builder = new MsSqlQueryBuilder();
			builder.insert({
				table: 'example',
				records: { value: 1 },
				primaryKey: 'id',
			});

			const { sql } = builder.toDatabaseQuery();

			expect(sql).toContain('OUTPUT INSERTED.[id] AS [id]');
		});
	});

	describe('select', () => {
		it('uses unparenthesized EXCEPT operands', () => {
			const builder = new MsSqlQueryBuilder();
			builder
				.select({ table: 'users' })
				.except({ table: 'employees' });
			const { sql } = builder.toDatabaseQuery();

			expect(sql).toEqual(
				'SELECT * FROM [users] EXCEPT SELECT * FROM [employees]'
			);
		});

		it('keeps the right-side EXCEPT WHERE clause unparenthesized', () => {
			const builder = new MsSqlQueryBuilder();
			builder
				.select({ table: 'users' })
				.except({ table: 'employees', where: { active: true } });
			const { sql, params } = builder.toDatabaseQuery();

			expect(sql).toEqual(
				'SELECT * FROM [users] EXCEPT SELECT * FROM [employees] ' +
					'WHERE ([active] = @p1)'
			);
			expect(params).toEqual([true]);
		});

		it('uses TOP when limit is set without offset', () => {
			const builder = new MsSqlQueryBuilder();
			builder.select({ columns: ['*'], table: 'users', limit: 10 });
			const { sql } = builder.toDatabaseQuery();

			expect(sql).toContain('TOP 10');
			expect(sql).not.toContain('OFFSET');
			expect(sql).not.toContain('FETCH NEXT');
		});

		it('uses OFFSET/FETCH when offset is 0', () => {
			const builder = new MsSqlQueryBuilder();
			builder.select({
				columns: ['*'],
				table: 'users',
				limit: 10,
				offset: 0,
				orderBy: { id: 'ASC' },
			});
			const { sql } = builder.toDatabaseQuery();

			expect(sql).not.toContain('TOP');
			expect(sql).toContain('OFFSET 0 ROWS');
			expect(sql).toContain('FETCH NEXT 10 ROWS ONLY');
		});

		it('uses OFFSET/FETCH when offset is greater than 0', () => {
			const builder = new MsSqlQueryBuilder();
			builder.select({
				columns: ['*'],
				table: 'users',
				limit: 10,
				offset: 20,
				orderBy: { id: 'ASC' },
			});
			const { sql } = builder.toDatabaseQuery();

			expect(sql).not.toContain('TOP');
			expect(sql).toContain('OFFSET 20 ROWS');
			expect(sql).toContain('FETCH NEXT 10 ROWS ONLY');
		});
	});
});

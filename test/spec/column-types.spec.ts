import 'jasmine';
import { ColumnType } from '@riao/dbal';
import { MsSqlDataDefinitionBuilder } from '../../src/ddl-builder';
import { MsSqlQueryBuilder } from '../../src/query-builder';

describe('MSSQL column types', () => {
	it('uses the same dialect types for DDL and queries', () => {
		const ddl = new MsSqlDataDefinitionBuilder();
		const types = ddl.getColumnTypes();

		expect(types.UUID).toBe('uniqueidentifier');
		expect(types.TIMESTAMP).toBe('DATETIME2');
		expect(new MsSqlQueryBuilder().getColumnTypes()).toEqual(types);
		expect(ddl.getQueryBuilder().getColumnTypes()).toEqual(types);
		expect(ddl.createColumnType({
			name: 'created',
			type: ColumnType.TIMESTAMP,
		})
			.toDatabaseQuery().sql).toBe('DATETIME2');
	});
});

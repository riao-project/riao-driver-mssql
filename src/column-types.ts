import { ColumnType } from '@riao/dbal';

export const msSqlColumnTypes = {
	...ColumnType,
	UUID: 'uniqueidentifier',
	BOOL: 'BIT',
	TINYINT: 'SMALLINT', // MSSQL tinyint cannot be signed.
	DOUBLE: 'REAL',
	TEXT: 'VARCHAR(max)', // TODO: nvarchar instead?
	BLOB: 'VARBINARY(max)',
	TIMESTAMP: 'DATETIME2',
};

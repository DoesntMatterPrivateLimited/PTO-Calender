#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4a3830b5250b6fd2f268ca5383b64a8ff0c8e1514b2bf05c403139c2ffa7b84f/contract';
import startContract from '../../snapshots/4a3830b5250b6fd2f268ca5383b64a8ff0c8e1514b2bf05c403139c2ffa7b84f/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7421c99121aec08492c30f75d44aecd4d997334436e277e72cf8249fecf48407/contract';
import endContract from '../../snapshots/7421c99121aec08492c30f75d44aecd4d997334436e277e72cf8249fecf48407/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'LeaveRequest',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('endDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isHalfDay', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('organizationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('reviewNote', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('reviewedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('reviewedByUserId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('startDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('Pending'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('type', 'text', {
            notNull: true,
            default: lit('Vacation'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'LeaveRequest_status_check_769b3142',
            sql`"status" IN ('Pending', 'Approved', 'Rejected', 'Cancelled')`,
          ),
          checkExpression(
            'LeaveRequest_type_check_e2d26780',
            sql`"type" IN ('Vacation', 'Sick', 'Personal', 'Unpaid')`,
          ),
          checkExpression('leave_request_date_range_cd17f3f0', sql`"endDate" >= "startDate"`),
          checkExpression(
            'leave_request_half_day_single_0ff30f68',
            sql`NOT "isHalfDay" OR "startDate" = "endDate"`,
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LeaveRequest',
        index: 'LeaveRequest_organizationId_reviewedByUserId_idx_9a4b35d9',
        columns: ['organizationId', 'reviewedByUserId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LeaveRequest',
        index: 'LeaveRequest_organizationId_startDate_endDate_idx_b7b01d99',
        columns: ['organizationId', 'startDate', 'endDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LeaveRequest',
        index: 'LeaveRequest_organizationId_status_startDate_idx_d5bd010a',
        columns: ['organizationId', 'status', 'startDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LeaveRequest',
        index: 'LeaveRequest_organizationId_userId_idx_28366c8d',
        columns: ['organizationId', 'userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LeaveRequest',
        index: 'LeaveRequest_organizationId_userId_startDate_idx_6ede1c1e',
        columns: ['organizationId', 'userId', 'startDate'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LeaveRequest',
        foreignKey: {
          name: 'LeaveRequest_organizationId_reviewedByUserId_fkey',
          columns: ['organizationId', 'reviewedByUserId'],
          references: {
            schema: 'public',
            table: 'OrganizationMember',
            columns: ['organizationId', 'userId'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LeaveRequest',
        foreignKey: {
          name: 'LeaveRequest_organizationId_userId_fkey',
          columns: ['organizationId', 'userId'],
          references: {
            schema: 'public',
            table: 'OrganizationMember',
            columns: ['organizationId', 'userId'],
          },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);

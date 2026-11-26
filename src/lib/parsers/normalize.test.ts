import test from "node:test";
import assert from "node:assert/strict";
import { findHeaderRow, normalizeRow } from "@/lib/parsers/normalize";
import { formatTime } from "@/lib/date";

test("prefers Time over Slot, expands merged Time,, columns, and parses HH:MM:SS", () => {
  const rows = [
    ["Slot", "Date", "Time", "", "Course Code", "Course Name", "Faculty"],
    ["Slot-8", "12.12.2026", "10:30:00", "12:00:00", "CSE241.8", "Data Structures", "[SMA] Sakib Mahmud"],
    ["Slot-11", "13.12.2026", "11:30:00", "13:00:00", "ECO461.5", "Introduction to Economics", "[SBA] Samia Ibnat Anika"],
    ["Slot-18", "15.12.2026", "14:30", "16:00", "EEE181.3", "Electrical Circuits Design I", "[SKAA] Dr. SK. Abdul Kader Arafin"],
  ];

  const header = findHeaderRow(rows);
  assert.ok(header);
  assert.equal(header.columns.time, undefined);
  assert.equal(header.columns.startTime, 2);
  assert.equal(header.columns.endTime, 3);

  const parsed = rows.slice(1).map((row) =>
    normalizeRow({
      courseCode: row[header.columns.courseCode!],
      courseTitle: row[header.columns.courseTitle!],
      date: row[header.columns.date!],
      startTime: row[header.columns.startTime!],
      endTime: row[header.columns.endTime!],
      faculty: row[header.columns.faculty!],
    }),
  );

  assert.equal(parsed[0]?.startTime, "10:30");
  assert.equal(parsed[0]?.endTime, "12:00");
  assert.equal(`${formatTime(parsed[0]!.startTime)} – ${formatTime(parsed[0]!.endTime)}`, "10:30 AM – 12:00 PM");

  assert.equal(parsed[1]?.startTime, "11:30");
  assert.equal(parsed[1]?.endTime, "13:00");
  assert.equal(`${formatTime(parsed[1]!.startTime)} – ${formatTime(parsed[1]!.endTime)}`, "11:30 AM – 1:00 PM");

  assert.equal(parsed[2]?.startTime, "14:30");
  assert.equal(parsed[2]?.endTime, "16:00");
  assert.equal(`${formatTime(parsed[2]!.startTime)} – ${formatTime(parsed[2]!.endTime)}`, "2:30 PM – 4:00 PM");
});

/* ==========================================================================
   Official DU 1st-Year Honours Annual Exam 2026 Routine (IASDS)
   Shared by build.mjs (static HTML) and client JS (live countdown & planner).
   All timestamps use Bangladesh Standard Time (UTC+06:00).
   ========================================================================== */

export const EXAM_VENUE = 'Curzon Hall, University of Dhaka';
export const EXAM_SESSION = 'DU 1st Year Honours Annual Exam 2026';

export const EXAM_SCHEDULE = [
  {
    courseCode: 'AST101',
    displayCode: 'AST-101',
    courseName: 'Introduction to Applied Statistics and Data Science',
    credits: 4,
    durationHours: 4,
    dateStr: '2026-12-13',
    dateLabel: '13 Dec 2026',
    shortDate: '13 Dec',
    dayLabel: 'Sunday',
    shortDay: 'Sun',
    timeLabel: '9:00 AM – 1:00 PM',
    startIso: '2026-12-13T09:00:00+06:00',
    endIso: '2026-12-13T13:00:00+06:00',
    gapDays: null,
    gapLabel: 'First Exam',
    courseUrl: 'courses/ast101/index.html',
  },
  {
    courseCode: 'AST102',
    displayCode: 'AST-102',
    courseName: 'Elements of Probability',
    credits: 4,
    durationHours: 4,
    dateStr: '2026-12-20',
    dateLabel: '20 Dec 2026',
    shortDate: '20 Dec',
    dayLabel: 'Sunday',
    shortDay: 'Sun',
    timeLabel: '9:00 AM – 1:00 PM',
    startIso: '2026-12-20T09:00:00+06:00',
    endIso: '2026-12-20T13:00:00+06:00',
    gapDays: 7,
    gapLabel: '7-day gap',
    courseUrl: 'courses/ast102/index.html',
  },
  {
    courseCode: 'MATH103',
    displayCode: 'MATH-103',
    courseName: 'Foundations of Mathematics',
    credits: 3,
    durationHours: 3,
    dateStr: '2026-12-24',
    dateLabel: '24 Dec 2026',
    shortDate: '24 Dec',
    dayLabel: 'Thursday',
    shortDay: 'Thu',
    timeLabel: '9:00 AM – 12:00 PM',
    startIso: '2026-12-24T09:00:00+06:00',
    endIso: '2026-12-24T12:00:00+06:00',
    gapDays: 4,
    gapLabel: '4-day gap',
    courseUrl: 'courses/math103/index.html',
  },
  {
    courseCode: 'MATH104',
    displayCode: 'MATH-104',
    courseName: 'Differential Calculus',
    credits: 3,
    durationHours: 3,
    dateStr: '2026-12-28',
    dateLabel: '28 Dec 2026',
    shortDate: '28 Dec',
    dayLabel: 'Monday',
    shortDay: 'Mon',
    timeLabel: '9:00 AM – 12:00 PM',
    startIso: '2026-12-28T09:00:00+06:00',
    endIso: '2026-12-28T12:00:00+06:00',
    gapDays: 4,
    gapLabel: '4-day gap',
    courseUrl: 'courses/math104/index.html',
  },
  {
    courseCode: 'MATH105',
    displayCode: 'MATH-105',
    courseName: 'Integral Calculus',
    credits: 3,
    durationHours: 3,
    dateStr: '2027-01-03',
    dateLabel: '03 Jan 2027',
    shortDate: '03 Jan',
    dayLabel: 'Sunday',
    shortDay: 'Sun',
    timeLabel: '9:00 AM – 12:00 PM',
    startIso: '2027-01-03T09:00:00+06:00',
    endIso: '2027-01-03T12:00:00+06:00',
    gapDays: 6,
    gapLabel: '6-day gap',
    courseUrl: 'courses/math105/index.html',
  },
  {
    courseCode: 'MATH106',
    displayCode: 'MATH-106',
    courseName: 'Linear Algebra',
    credits: 3,
    durationHours: 3,
    dateStr: '2027-01-07',
    dateLabel: '07 Jan 2027',
    shortDate: '07 Jan',
    dayLabel: 'Thursday',
    shortDay: 'Thu',
    timeLabel: '9:00 AM – 12:00 PM',
    startIso: '2027-01-07T09:00:00+06:00',
    endIso: '2027-01-07T12:00:00+06:00',
    gapDays: 4,
    gapLabel: '4-day gap',
    courseUrl: 'courses/math106/index.html',
  },
  {
    courseCode: 'ECON107',
    displayCode: 'ECON-107',
    courseName: 'Economics',
    credits: 4,
    durationHours: 4,
    dateStr: '2027-01-13',
    dateLabel: '13 Jan 2027',
    shortDate: '13 Jan',
    dayLabel: 'Wednesday',
    shortDay: 'Wed',
    timeLabel: '9:00 AM – 1:00 PM',
    startIso: '2027-01-13T09:00:00+06:00',
    endIso: '2027-01-13T13:00:00+06:00',
    gapDays: 6,
    gapLabel: '6-day gap',
    courseUrl: 'courses/econ107/index.html',
  },
];

export function getExamByCourse(courseCode) {
  return EXAM_SCHEDULE.find((e) => e.courseCode === courseCode) || null;
}

export function getExamState(exam, nowMs = Date.now()) {
  const startMs = Date.parse(exam.startIso);
  const endMs = Date.parse(exam.endIso);
  if (nowMs >= endMs) {
    return { status: 'done', msUntilStart: 0, days: 0, hours: 0, mins: 0, daysCeil: 0 };
  }
  if (nowMs >= startMs) {
    return { status: 'live', msUntilStart: 0, days: 0, hours: 0, mins: 0, daysCeil: 0 };
  }
  const diff = startMs - nowMs;
  const totalMins = Math.max(1, Math.floor(diff / 60000));
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  const daysCeil = Math.max(1, Math.ceil(diff / (24 * 60 * 60 * 1000)));
  return { status: 'upcoming', msUntilStart: diff, days, hours, mins, daysCeil };
}

export function getNextUpcomingExam(nowMs = Date.now()) {
  for (const exam of EXAM_SCHEDULE) {
    const st = getExamState(exam, nowMs);
    if (st.status !== 'done') return exam;
  }
  return null;
}

export function formatShortCountdown(state) {
  if (state.status === 'done') return 'Completed';
  if (state.status === 'live') return 'Exam in progress';
  if (state.days >= 1) return `${state.days}d ${state.hours}h left`;
  if (state.hours >= 1) return `${state.hours}h ${state.mins}m left`;
  return `${state.mins}m left`;
}

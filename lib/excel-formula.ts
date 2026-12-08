export type SheetCells = Record<string, { value: string | number | null; formula: string | null }>;

// The formula engine behind the Excel Efficiency workspace: Excel's operators (+ - * / ^ % & = <> < > <= >=)
// and the functions of Excel 2013's Function Library that the papers use. Results are what Excel shows:
// a number, text, TRUE/FALSE (saved as the text "TRUE"/"FALSE") or an error such as #DIV/0! or #N/A.

const CELL_REF = /^[A-Z]{1,2}[0-9]{1,3}$/;

export type FunctionInfo = { name: string; category: FunctionCategory; syntax: string; description: string };
export type FunctionCategory = "Financial" | "Logical" | "Text" | "Date & Time" | "Lookup & Reference" | "Math & Trig" | "Statistical" | "Information";
// Shown in the Insert Function dialog and the FORMULAS tab menus, as Excel words them.
export const FUNCTION_LIBRARY: FunctionInfo[] = [
  { name: "PMT", category: "Financial", syntax: "PMT(rate,nper,pv,[fv],[type])", description: "Calculates the payment for a loan based on constant payments and a constant interest rate." },
  { name: "FV", category: "Financial", syntax: "FV(rate,nper,pmt,[pv],[type])", description: "Returns the future value of an investment based on periodic, constant payments and a constant interest rate." },
  { name: "PV", category: "Financial", syntax: "PV(rate,nper,pmt,[fv],[type])", description: "Returns the present value of an investment: the total amount that a series of future payments is worth now." },
  { name: "AND", category: "Logical", syntax: "AND(logical1,[logical2],...)", description: "Checks whether all arguments are TRUE, and returns TRUE if all arguments are TRUE." },
  { name: "FALSE", category: "Logical", syntax: "FALSE()", description: "Returns the logical value FALSE." },
  { name: "IF", category: "Logical", syntax: "IF(logical_test,[value_if_true],[value_if_false])", description: "Checks whether a condition is met, and returns one value if TRUE, and another value if FALSE." },
  { name: "IFERROR", category: "Logical", syntax: "IFERROR(value,value_if_error)", description: "Returns value_if_error if expression is an error and the value of the expression itself otherwise." },
  { name: "IFNA", category: "Logical", syntax: "IFNA(value,value_if_na)", description: "Returns the value you specify if the expression resolves to #N/A, otherwise returns the result of the expression." },
  { name: "XOR", category: "Logical", syntax: "XOR(logical1,[logical2],...)", description: "Returns a logical 'Exclusive Or' of all arguments." },
  { name: "IFS", category: "Logical", syntax: "IFS(logical_test1,value_if_true1,[logical_test2,value_if_true2],...)", description: "Checks whether one or more conditions are met and returns a value that corresponds to the first TRUE condition (Excel 2019 and later; in Excel 2013 use nested IF)." },
  { name: "NOT", category: "Logical", syntax: "NOT(logical)", description: "Changes FALSE to TRUE, or TRUE to FALSE." },
  { name: "OR", category: "Logical", syntax: "OR(logical1,[logical2],...)", description: "Checks whether any of the arguments are TRUE, and returns TRUE or FALSE. Returns FALSE only if all arguments are FALSE." },
  { name: "TRUE", category: "Logical", syntax: "TRUE()", description: "Returns the logical value TRUE." },
  { name: "CONCATENATE", category: "Text", syntax: "CONCATENATE(text1,[text2],...)", description: "Joins several text strings into one text string." },
  { name: "EXACT", category: "Text", syntax: "EXACT(text1,text2)", description: "Checks whether two text strings are exactly the same, and returns TRUE or FALSE. EXACT is case-sensitive." },
  { name: "FIND", category: "Text", syntax: "FIND(find_text,within_text,[start_num])", description: "Returns the starting position of one text string within another text string. FIND is case-sensitive." },
  { name: "LEFT", category: "Text", syntax: "LEFT(text,[num_chars])", description: "Returns the specified number of characters from the start of a text string." },
  { name: "LEN", category: "Text", syntax: "LEN(text)", description: "Returns the number of characters in a text string." },
  { name: "LOWER", category: "Text", syntax: "LOWER(text)", description: "Converts all letters in a text string to lowercase." },
  { name: "MID", category: "Text", syntax: "MID(text,start_num,num_chars)", description: "Returns the characters from the middle of a text string, given a starting position and length." },
  { name: "PROPER", category: "Text", syntax: "PROPER(text)", description: "Converts a text string to proper case; the first letter in each word to uppercase, and all other letters to lowercase." },
  { name: "REPT", category: "Text", syntax: "REPT(text,number_times)", description: "Repeats text a given number of times." },
  { name: "RIGHT", category: "Text", syntax: "RIGHT(text,[num_chars])", description: "Returns the specified number of characters from the end of a text string." },
  { name: "SUBSTITUTE", category: "Text", syntax: "SUBSTITUTE(text,old_text,new_text,[instance_num])", description: "Replaces existing text with new text in a text string." },
  { name: "TRIM", category: "Text", syntax: "TRIM(text)", description: "Removes all spaces from a text string except for single spaces between words." },
  { name: "UPPER", category: "Text", syntax: "UPPER(text)", description: "Converts a text string to all uppercase letters." },
  { name: "DATE", category: "Date & Time", syntax: "DATE(year,month,day)", description: "Returns the number that represents the date in Microsoft Excel date-time code." },
  { name: "DAY", category: "Date & Time", syntax: "DAY(serial_number)", description: "Returns the day of the month, a number from 1 to 31." },
  { name: "DAYS", category: "Date & Time", syntax: "DAYS(end_date,start_date)", description: "Returns the number of days between the two dates." },
  { name: "MONTH", category: "Date & Time", syntax: "MONTH(serial_number)", description: "Returns the month, a number from 1 (January) to 12 (December)." },
  { name: "NOW", category: "Date & Time", syntax: "NOW()", description: "Returns the current date and time formatted as a date and time." },
  { name: "TODAY", category: "Date & Time", syntax: "TODAY()", description: "Returns the current date formatted as a date." },
  { name: "YEAR", category: "Date & Time", syntax: "YEAR(serial_number)", description: "Returns the year of a date, an integer in the range 1900 - 9999." },
  { name: "CHOOSE", category: "Lookup & Reference", syntax: "CHOOSE(index_num,value1,[value2],...)", description: "Chooses a value or action to perform from a list of values, based on an index number." },
  { name: "HLOOKUP", category: "Lookup & Reference", syntax: "HLOOKUP(lookup_value,table_array,row_index_num,[range_lookup])", description: "Looks for a value in the top row of a table or array of values and returns the value in the same column from a row you specify." },
  { name: "INDEX", category: "Lookup & Reference", syntax: "INDEX(array,row_num,[column_num])", description: "Returns a value or reference of the cell at the intersection of a particular row and column, in a given range." },
  { name: "MATCH", category: "Lookup & Reference", syntax: "MATCH(lookup_value,lookup_array,[match_type])", description: "Returns the relative position of an item in an array that matches a specified value in a specified order." },
  { name: "VLOOKUP", category: "Lookup & Reference", syntax: "VLOOKUP(lookup_value,table_array,col_index_num,[range_lookup])", description: "Looks for a value in the leftmost column of a table, and then returns a value in the same row from a column you specify." },
  { name: "ABS", category: "Math & Trig", syntax: "ABS(number)", description: "Returns the absolute value of a number, a number without its sign." },
  { name: "INT", category: "Math & Trig", syntax: "INT(number)", description: "Rounds a number down to the nearest integer." },
  { name: "MOD", category: "Math & Trig", syntax: "MOD(number,divisor)", description: "Returns the remainder after a number is divided by a divisor." },
  { name: "PI", category: "Math & Trig", syntax: "PI()", description: "Returns the value of Pi, 3.14159265358979, accurate to 15 digits." },
  { name: "POWER", category: "Math & Trig", syntax: "POWER(number,power)", description: "Returns the result of a number raised to a power." },
  { name: "PRODUCT", category: "Math & Trig", syntax: "PRODUCT(number1,[number2],...)", description: "Multiplies all the numbers given as arguments." },
  { name: "ROUND", category: "Math & Trig", syntax: "ROUND(number,num_digits)", description: "Rounds a number to a specified number of digits." },
  { name: "ROUNDDOWN", category: "Math & Trig", syntax: "ROUNDDOWN(number,num_digits)", description: "Rounds a number down, toward zero." },
  { name: "ROUNDUP", category: "Math & Trig", syntax: "ROUNDUP(number,num_digits)", description: "Rounds a number up, away from zero." },
  { name: "SQRT", category: "Math & Trig", syntax: "SQRT(number)", description: "Returns the square root of a number." },
  { name: "SUM", category: "Math & Trig", syntax: "SUM(number1,[number2],...)", description: "Adds all the numbers in a range of cells." },
  { name: "SUMIF", category: "Math & Trig", syntax: "SUMIF(range,criteria,[sum_range])", description: "Adds the cells specified by a given condition or criteria." },
  { name: "SUMIFS", category: "Math & Trig", syntax: "SUMIFS(sum_range,criteria_range1,criteria1,[criteria_range2,criteria2],...)", description: "Adds the cells specified by a given set of conditions or criteria." },
  { name: "SUMPRODUCT", category: "Math & Trig", syntax: "SUMPRODUCT(array1,[array2],...)", description: "Returns the sum of the products of corresponding ranges or arrays." },
  { name: "TRUNC", category: "Math & Trig", syntax: "TRUNC(number,[num_digits])", description: "Truncates a number to an integer by removing the decimal, or fractional, part of the number." },
  { name: "AVERAGE", category: "Statistical", syntax: "AVERAGE(number1,[number2],...)", description: "Returns the average (arithmetic mean) of its arguments, which can be numbers or names, arrays, or references that contain numbers." },
  { name: "AVERAGEIF", category: "Statistical", syntax: "AVERAGEIF(range,criteria,[average_range])", description: "Finds average (arithmetic mean) for the cells specified by a given condition or criteria." },
  { name: "AVERAGEIFS", category: "Statistical", syntax: "AVERAGEIFS(average_range,criteria_range1,criteria1,[criteria_range2,criteria2],...)", description: "Finds average (arithmetic mean) for the cells specified by a given set of conditions or criteria." },
  { name: "COUNT", category: "Statistical", syntax: "COUNT(value1,[value2],...)", description: "Counts the number of cells in a range that contain numbers." },
  { name: "COUNTA", category: "Statistical", syntax: "COUNTA(value1,[value2],...)", description: "Counts the number of cells in a range that are not empty." },
  { name: "COUNTBLANK", category: "Statistical", syntax: "COUNTBLANK(range)", description: "Counts the number of empty cells in a specified range of cells." },
  { name: "COUNTIF", category: "Statistical", syntax: "COUNTIF(range,criteria)", description: "Counts the number of cells within a range that meet the given condition." },
  { name: "COUNTIFS", category: "Statistical", syntax: "COUNTIFS(criteria_range1,criteria1,[criteria_range2,criteria2],...)", description: "Counts the number of cells specified by a given set of conditions or criteria." },
  { name: "LARGE", category: "Statistical", syntax: "LARGE(array,k)", description: "Returns the k-th largest value in a data set. For example, the fifth largest number." },
  { name: "MAX", category: "Statistical", syntax: "MAX(number1,[number2],...)", description: "Returns the largest value in a set of values. Ignores logical values and text." },
  { name: "MEDIAN", category: "Statistical", syntax: "MEDIAN(number1,[number2],...)", description: "Returns the median, or the number in the middle of the set of given numbers." },
  { name: "MIN", category: "Statistical", syntax: "MIN(number1,[number2],...)", description: "Returns the smallest number in a set of values. Ignores logical values and text." },
  { name: "RANK", category: "Statistical", syntax: "RANK(number,ref,[order])", description: "Returns the rank of a number in a list of numbers: its size relative to other values in the list." },
  { name: "SMALL", category: "Statistical", syntax: "SMALL(array,k)", description: "Returns the k-th smallest value in a data set. For example, the fifth smallest number." },
  // Added Dec 2026 for the Formula Practice page (the Samradhi Excel formula booklet). All are in Excel 2013.
  { name: "QUOTIENT", category: "Math & Trig", syntax: "QUOTIENT(numerator,denominator)", description: "Returns the integer portion of a division." },
  { name: "CEILING", category: "Math & Trig", syntax: "CEILING(number,significance)", description: "Rounds a number up, to the nearest multiple of significance." },
  { name: "FLOOR", category: "Math & Trig", syntax: "FLOOR(number,significance)", description: "Rounds a number down, toward zero, to the nearest multiple of significance." },
  { name: "MROUND", category: "Math & Trig", syntax: "MROUND(number,multiple)", description: "Returns a number rounded to the desired multiple." },
  { name: "EVEN", category: "Math & Trig", syntax: "EVEN(number)", description: "Rounds a positive number up and negative number down to the nearest even integer." },
  { name: "ODD", category: "Math & Trig", syntax: "ODD(number)", description: "Rounds a positive number up and negative number down to the nearest odd integer." },
  { name: "CHAR", category: "Text", syntax: "CHAR(number)", description: "Returns the character specified by the code number from the character set for your computer." },
  { name: "CODE", category: "Text", syntax: "CODE(text)", description: "Returns a numeric code for the first character in a text string, in the character set used by your computer." },
  { name: "CLEAN", category: "Text", syntax: "CLEAN(text)", description: "Removes all nonprintable characters from text." },
  { name: "FIXED", category: "Text", syntax: "FIXED(number,[decimals],[no_commas])", description: "Rounds a number to the specified number of decimals and returns the result as text with or without commas." },
  { name: "T", category: "Text", syntax: "T(value)", description: "Checks whether a value is text, and returns the text if it is, or returns double quotes (empty text) if it is not." },
  { name: "NUMBERVALUE", category: "Text", syntax: "NUMBERVALUE(text,[decimal_separator],[group_separator])", description: "Converts text to number in a locale-independent manner." },
  { name: "ISNUMBER", category: "Information", syntax: "ISNUMBER(value)", description: "Checks whether a value is a number, and returns TRUE or FALSE." },
  { name: "ISTEXT", category: "Information", syntax: "ISTEXT(value)", description: "Checks whether a value is text, and returns TRUE or FALSE." },
  { name: "ISERROR", category: "Information", syntax: "ISERROR(value)", description: "Checks whether a value is an error (#N/A, #VALUE!, #REF!, #DIV/0!, #NUM!, #NAME?, or #NULL!), and returns TRUE or FALSE." },
  { name: "ISBLANK", category: "Information", syntax: "ISBLANK(value)", description: "Checks whether a reference is to an empty cell, and returns TRUE or FALSE." },
  { name: "GCD", category: "Math & Trig", syntax: "GCD(number1,[number2],...)", description: "Returns the greatest common divisor." },
  { name: "LCM", category: "Math & Trig", syntax: "LCM(number1,[number2],...)", description: "Returns the least common multiple." },
  { name: "FACT", category: "Math & Trig", syntax: "FACT(number)", description: "Returns the factorial of a number, equal to 1*2*3*...* Number." },
  { name: "RAND", category: "Math & Trig", syntax: "RAND()", description: "Returns a random number greater than or equal to 0 and less than 1, evenly distributed (changes on recalculation)." },
  { name: "RANDBETWEEN", category: "Math & Trig", syntax: "RANDBETWEEN(bottom,top)", description: "Returns a random number between the numbers you specify." },
  { name: "SEARCH", category: "Text", syntax: "SEARCH(find_text,within_text,[start_num])", description: "Returns the number of the character at which a specific character or text string is first found, reading left to right (not case-sensitive)." },
  { name: "REPLACE", category: "Text", syntax: "REPLACE(old_text,start_num,num_chars,new_text)", description: "Replaces part of a text string with a different text string." },
  { name: "TEXT", category: "Text", syntax: "TEXT(value,format_text)", description: "Converts a value to text in a specific number format." },
  { name: "VALUE", category: "Text", syntax: "VALUE(text)", description: "Converts a text string that represents a number to a number." },
  { name: "WEEKDAY", category: "Date & Time", syntax: "WEEKDAY(serial_number,[return_type])", description: "Returns a number from 1 to 7 identifying the day of the week of a date." },
  { name: "EDATE", category: "Date & Time", syntax: "EDATE(start_date,months)", description: "Returns the serial number of the date that is the indicated number of months before or after the start date." },
  { name: "EOMONTH", category: "Date & Time", syntax: "EOMONTH(start_date,months)", description: "Returns the serial number of the last day of the month before or after a specified number of months." },
  { name: "DATEVALUE", category: "Date & Time", syntax: "DATEVALUE(date_text)", description: "Converts a date in the form of text to a number that represents the date in Microsoft Excel date-time code." },
  { name: "TIMEVALUE", category: "Date & Time", syntax: "TIMEVALUE(time_text)", description: "Converts a text time to an Excel serial number for a time, a number from 0 (12:00:00 AM) to 0.999988426 (11:59:59 PM)." },
  { name: "NETWORKDAYS", category: "Date & Time", syntax: "NETWORKDAYS(start_date,end_date,[holidays])", description: "Returns the number of whole workdays between two dates." },
  { name: "WORKDAY", category: "Date & Time", syntax: "WORKDAY(start_date,days,[holidays])", description: "Returns the serial number of the date before or after a specified number of workdays." },
  { name: "YEARFRAC", category: "Date & Time", syntax: "YEARFRAC(start_date,end_date,[basis])", description: "Returns the year fraction representing the number of whole days between start_date and end_date." },
  { name: "DAYS360", category: "Date & Time", syntax: "DAYS360(start_date,end_date,[method])", description: "Returns the number of days between two dates based on a 360-day year (twelve 30-day months)." },
  { name: "WEEKNUM", category: "Date & Time", syntax: "WEEKNUM(serial_number,[return_type])", description: "Returns the week number in the year." },
  { name: "ISOWEEKNUM", category: "Date & Time", syntax: "ISOWEEKNUM(date)", description: "Returns number of the ISO week number of the year for a given date." },
  { name: "TIME", category: "Date & Time", syntax: "TIME(hour,minute,second)", description: "Converts hours, minutes, and seconds given as numbers to an Excel serial number, formatted with a time format." },
  { name: "HOUR", category: "Date & Time", syntax: "HOUR(serial_number)", description: "Returns the hour as a number from 0 (12:00 A.M.) to 23 (11:00 P.M.)." },
  { name: "MINUTE", category: "Date & Time", syntax: "MINUTE(serial_number)", description: "Returns the minute, a number from 0 to 59." },
  { name: "SECOND", category: "Date & Time", syntax: "SECOND(serial_number)", description: "Returns the second, a number from 0 to 59." },
  { name: "LOOKUP", category: "Lookup & Reference", syntax: "LOOKUP(lookup_value,lookup_vector,[result_vector])", description: "Looks up a value either from a one-row or one-column range. The lookup range must be in ascending order." },
];
const FUNCTIONS = new Set(FUNCTION_LIBRARY.map((fn) => fn.name));
// Functions Excel 2013 calculates but does not list in Insert Function (so the dialog stays as Excel shows it).
const HIDDEN_FUNCTIONS = new Set(["DATEDIF"]);
const IS_FUNCTIONS = new Set(["ISERROR", "ISNUMBER", "ISTEXT", "ISBLANK"]);

export function columnLetters(index: number): string {
  let value = index, letters = "";
  while (value >= 0) { letters = String.fromCharCode(65 + (value % 26)) + letters; value = Math.floor(value / 26) - 1; }
  return letters;
}
export function columnIndex(letters: string): number {
  let value = 0;
  for (const char of letters.toUpperCase()) value = value * 26 + (char.charCodeAt(0) - 64);
  return value - 1;
}
export function parseCellRef(ref: string): { col: number; row: number } | null {
  const match = ref.toUpperCase().match(/^([A-Z]{1,2})([0-9]{1,3})$/);
  if (!match) return null;
  return { col: columnIndex(match[1]), row: Number(match[2]) };
}

// ---------- values ----------
type Scalar = number | string | boolean | null;
type Range = { kind: "range"; rows: Scalar[][] };
type Value = Scalar | Range;
class FormulaError extends Error { code: string; constructor(code: string) { super(code); this.code = code; } }
const fail = (code: string): never => { throw new FormulaError(code); };
const isRange = (value: Value): value is Range => Boolean(value && typeof value === "object" && (value as Range).kind === "range");
const cellsOf = (value: Value): Scalar[] => (isRange(value) ? value.rows.flat() : [value]);
const ERROR_TEXT = /^#(DIV\/0!|N\/A|NAME\?|NUM!|REF!|VALUE!|NULL!|ERROR!)$/;

function scalar(value: Value): Scalar {
  if (!isRange(value)) return value;
  return value.rows[0]?.[0] ?? null;
}
function toNumber(value: Value): number {
  const v = scalar(value);
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v === null || v === "") return 0;
  const parsed = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : fail("#VALUE!");
}
function toText(value: Value): string {
  const v = scalar(value);
  if (v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e10) / 1e10);
  return v;
}
function toBool(value: Value): boolean {
  const v = scalar(value);
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (v === null || v === "") return false;
  if (/^true$/i.test(v)) return true;
  if (/^false$/i.test(v)) return false;
  return fail("#VALUE!");
}
/** Numbers only, as SUM/AVERAGE/MAX read their arguments: text and blanks in ranges are skipped. */
function numbersOf(args: Value[]): number[] {
  return args.flatMap((arg) => (isRange(arg) ? arg.rows.flat().filter((v): v is number => typeof v === "number") : [toNumber(arg)]));
}
/** COUNTIF/SUMIF criteria: 5, ">5", "<=10", "<>x", "=x", text with * and ? wildcards. */
function criteriaTest(criteria: Value): (cell: Scalar) => boolean {
  const raw = scalar(criteria);
  if (typeof raw === "number") return (cell) => typeof cell === "number" ? cell === raw : cell !== null && Number(cell) === raw;
  const text = toText(raw);
  const match = text.match(/^(<=|>=|<>|<|>|=)?([\s\S]*)$/)!;
  const operator = match[1] ?? "=", operand = match[2];
  const number = operand.trim() !== "" && Number.isFinite(Number(operand)) ? Number(operand) : null;
  if (number !== null && operator !== "=" && operator !== "<>") return (cell) => typeof cell === "number" && (operator === "<" ? cell < number : operator === ">" ? cell > number : operator === "<=" ? cell <= number : cell >= number);
  const pattern = new RegExp(`^${operand.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`, "i");
  const equal = (cell: Scalar) => number !== null && typeof cell === "number" ? cell === number : operand === "" ? cell === null || cell === "" : pattern.test(toText(cell));
  return operator === "<>" ? (cell) => !equal(cell) : equal;
}
const compareValues = (a: Scalar, b: Scalar) => {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return toText(a).toLowerCase().localeCompare(toText(b).toLowerCase());
};

// Dates are Excel serial numbers: 1 = 1 January 1900 (day 0 = 30 December 1899, as Excel counts).
const EPOCH = Date.UTC(1899, 11, 30);
export const serialToDate = (serial: number) => new Date(EPOCH + Math.round(serial * 86400000));
export const dateToSerial = (date: Date) => (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()) - EPOCH) / 86400000;
const round = (value: number, digits: number, mode: "half" | "up" | "down") => {
  const factor = 10 ** digits, scaled = Math.abs(value) * factor;
  const r = mode === "half" ? Math.round(scaled + 1e-9) : mode === "up" ? Math.ceil(scaled - 1e-9) : Math.floor(scaled + 1e-9);
  return (Math.sign(value) * r) / factor;
};
function lookupPosition(needle: Scalar, haystack: Scalar[], exact: boolean): number {
  if (exact) { const test = criteriaTest(needle === null ? "" : typeof needle === "number" ? needle : `=${toText(needle)}`); return haystack.findIndex((cell) => test(cell)); }
  let found = -1;
  for (let i = 0; i < haystack.length; i++) { if (haystack[i] === null) continue; if (compareValues(haystack[i], needle) <= 0) found = i; else break; }
  return found;
}

// ---------- helpers for the date, time and TEXT functions ----------
const ymd = (serial: number) => { const d = serialToDate(Math.floor(serial)); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() }; };
const serialOf = (y: number, m: number, d: number) => (Date.UTC(y, m, d) - EPOCH) / 86400000;
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const MONTH_WORDS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** DATEVALUE's reading of date text. Numeric dates are day first (15-08-2002, 15/8/2002), as on an Indian-locale PC and
 * in the sample sheets; also 2002-08-15, 15-Aug-2002, 15 August 2002 and Aug 15, 2002. A time after the date is ignored. */
function dateFromText(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/\s+\d{1,2}:\d{2}(:\d{2})?\s*(am|pm)?$/, "").replace(/,/g, " ").replace(/\s+/g, " ");
  const year = (y: string) => (y.length <= 2 ? (Number(y) < 30 ? 2000 : 1900) + Number(y) : Number(y));
  const month = (word: string) => { const i = MONTH_WORDS.indexOf(word.slice(0, 3)); return i < 0 || !MONTH_WORDS[i] || !(word.length === 3 || "january february march april may june july august september october november december sept".includes(word)) ? -1 : i; };
  let y: number, m: number, d: number, found: RegExpMatchArray | null;
  if ((found = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) { y = +found[1]; m = +found[2] - 1; d = +found[3]; }
  else if ((found = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/))) { d = +found[1]; m = +found[2] - 1; y = year(found[3]); }
  else if ((found = t.match(/^(\d{1,2})[- ]([a-z]+)[- ](\d{2}|\d{4})$/))) { d = +found[1]; m = month(found[2]); y = year(found[3]); }
  else if ((found = t.match(/^([a-z]+) (\d{1,2}) (\d{2}|\d{4})$/))) { m = month(found[1]); d = +found[2]; y = year(found[3]); }
  else return null;
  if (m < 0 || m > 11 || d < 1 || d > daysInMonth(y, m) || y < 1900 || y > 9999) return null;
  return serialOf(y, m, d);
}
const isWorkday = (serial: number, holidays: Set<number>) => { const day = new Date(Date.UTC(ymd(serial).y, ymd(serial).m, ymd(serial).d)).getUTCDay(); return day !== 0 && day !== 6 && !holidays.has(serial); };
/** Day counts on a 360-day year. us = Excel's US (NASD) rule, else the European one. */
function days360(start: number, end: number, us: boolean): number {
  const a = ymd(start), b = ymd(end);
  let d1 = a.d, d2 = b.d, m2 = b.m, y2 = b.y;
  if (us) {
    if (d1 === daysInMonth(a.y, a.m)) d1 = 30;
    if (d2 === 31) { if (d1 < 30) { d2 = 1; m2 += 1; if (m2 > 11) { m2 = 0; y2 += 1; } } else d2 = 30; }
  } else { if (d1 === 31) d1 = 30; if (d2 === 31) d2 = 30; }
  return (y2 - a.y) * 360 + (m2 - a.m) * 30 + (d2 - d1);
}
function isoWeek(serial: number): number {
  const { y, m, d } = ymd(serial), date = new Date(Date.UTC(y, m, d)), day = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((date.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
}
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
function yearFrac(startSerial: number, endSerial: number, basis: number): number {
  let start = Math.floor(startSerial), end = Math.floor(endSerial);
  if (start > end) [start, end] = [end, start];
  const a = ymd(start), b = ymd(end), days = end - start;
  if (basis === 0) {
    const lastFebA = a.m === 1 && a.d === daysInMonth(a.y, 1), lastFebB = b.m === 1 && b.d === daysInMonth(b.y, 1);
    let d1 = a.d, d2 = b.d;
    if (lastFebA && lastFebB) d2 = 30;
    if (lastFebA) d1 = 30;
    if (d2 === 31 && d1 >= 30) d2 = 30;
    if (d1 === 31) d1 = 30;
    return ((b.y - a.y) * 360 + (b.m - a.m) * 30 + (d2 - d1)) / 360;
  }
  if (basis === 2) return days / 360;
  if (basis === 3) return days / 365;
  if (basis === 4) return days360(start, end, false) / 360;
  if (basis !== 1) return fail("#NUM!");
  // Actual/actual: within one year, 366 if a 29 February falls in the span; otherwise the average year length.
  const oneYearOn = serialOf(a.y + 1, a.m, Math.min(a.d, daysInMonth(a.y + 1, a.m)));
  if (end <= oneYearOn) {
    let leap = a.y === b.y ? isLeap(a.y) : false;
    if (a.y !== b.y) for (let y = a.y; y <= b.y; y++) { if (!isLeap(y)) continue; const feb29 = serialOf(y, 1, 29); if (feb29 >= start && feb29 <= end) leap = true; }
    return days / (leap ? 366 : 365);
  }
  let total = 0; for (let y = a.y; y <= b.y; y++) total += isLeap(y) ? 366 : 365;
  return days / (total / (b.y - a.y + 1));
}
/** A time as Excel reads it: a serial (its fraction is the time) or text like "18:45", "6:45 PM", "18:45:30". */
function timeOf(value: Value): number {
  const v = scalar(value);
  if (typeof v === "string") {
    const m = v.trim().match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s*(AM|PM)?$/i);
    if (m) { let h = Number(m[1]) % (m[4] ? 12 : 24); if (m[4]?.toUpperCase() === "PM") h += 12; return (h * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0)) / 86400; }
  }
  return toNumber(value);
}
const secondsOfDay = (serial: number) => Math.round((serial - Math.floor(serial)) * 86400) % 86400;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** TEXT(value, format): the date / time codes (d dd ddd dddd m mm mmm mmmm yy yyyy h hh mm ss AM/PM) and number codes (0 0.00 #,##0 0%). */
function formatText(value: Value, format: string): string {
  const v = scalar(value);
  if (/[dyhs]|m/i.test(format.replace(/"[^"]*"/g, "")) && !/[0#]/.test(format)) {
    const serial = toNumber(v), { y, m, d } = ymd(serial), secs = secondsOfDay(serial);
    const ampm = /AM\/PM/i.test(format);
    const hours = Math.floor(secs / 3600), mins = Math.floor((secs % 3600) / 60), s = secs % 60;
    const tokens = format.match(/"[^"]*"|AM\/PM|y+|m+|d+|h+|s+|./gi) ?? [];
    let afterHour = false;
    return tokens.map((token, i) => {
      const lower = token.toLowerCase();
      if (token.startsWith('"')) return token.slice(1, -1);
      if (/^am\/pm$/i.test(token)) return hours < 12 ? "AM" : "PM";
      if (lower[0] === "y") return lower.length <= 2 ? String(y).slice(-2) : String(y);
      if (lower[0] === "d") { afterHour = false; const wd = new Date(Date.UTC(y, m, d)).getUTCDay(); return lower.length === 1 ? String(d) : lower.length === 2 ? String(d).padStart(2, "0") : lower.length === 3 ? WEEKDAYS[wd].slice(0, 3) : WEEKDAYS[wd]; }
      if (lower[0] === "h") { afterHour = true; const h = ampm ? (hours % 12 || 12) : hours; return lower.length === 1 ? String(h) : String(h).padStart(2, "0"); }
      if (lower[0] === "s") return lower.length === 1 ? String(s) : String(s).padStart(2, "0");
      if (lower[0] === "m") {
        const nextCode = tokens.slice(i + 1).find((t) => /^[a-z]/i.test(t))?.toLowerCase() ?? "";
        if ((afterHour || nextCode.startsWith("s")) && lower.length <= 2) return lower.length === 1 ? String(mins) : String(mins).padStart(2, "0");
        return lower.length === 1 ? String(m + 1) : lower.length === 2 ? String(m + 1).padStart(2, "0") : lower.length === 3 ? MONTHS[m].slice(0, 3) : MONTHS[m];
      }
      return token;
    }).join("");
  }
  if (/[0#]/.test(format)) {
    let number = toNumber(v);
    const percent = format.includes("%");
    if (percent) number *= 100;
    const decimals = (format.split(".")[1]?.match(/[0#]/g) ?? []).length;
    const fixed = round(number, decimals, "half").toFixed(decimals);
    const [whole, fraction] = fixed.split(".");
    const grouped = format.includes(",") ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : whole;
    return grouped + (fraction ? `.${fraction}` : "") + (percent ? "%" : "");
  }
  return toText(v);
}

function callFunction(name: string, args: Value[]): Value {
  const n = (i: number, fallback?: number) => (args[i] === undefined ? (fallback ?? fail("#VALUE!")) : toNumber(args[i]));
  const t = (i: number) => (args[i] === undefined ? "" : toText(args[i]));
  const range = (i: number): Range => { const value = args[i]; return isRange(value) ? value : { kind: "range", rows: [[scalar(value ?? null)]] }; };
  // COUNTIFS/SUMIFS/AVERAGEIFS: which positions meet every (criteria_range, criteria) pair from argument "from" on.
  const matchingRows = (from: number, length: number): boolean[] => {
    if (args.length <= from || (args.length - from) % 2) fail("#VALUE!");
    const keep = Array.from({ length }, () => true);
    for (let i = from; i < args.length; i += 2) {
      const keys = range(i).rows.flat(), test = criteriaTest(args[i + 1] ?? null);
      if (keys.length !== length) fail("#VALUE!");
      keys.forEach((key, at) => { if (!test(key)) keep[at] = false; });
    }
    return keep;
  };
  switch (name) {
    // Math & Trig
    case "SUM": return numbersOf(args).reduce((a, b) => a + b, 0);
    case "PRODUCT": return numbersOf(args).reduce((a, b) => a * b, 1);
    case "ROUND": return round(n(0), n(1, 0), "half");
    case "ROUNDUP": return round(n(0), n(1, 0), "up");
    case "ROUNDDOWN": case "TRUNC": return round(n(0), n(1, 0), "down");
    case "INT": return Math.floor(n(0));
    case "ABS": return Math.abs(n(0));
    case "SQRT": return n(0) < 0 ? fail("#NUM!") : Math.sqrt(n(0));
    case "POWER": return n(0) ** n(1);
    case "MOD": { const d = n(1); if (d === 0) fail("#DIV/0!"); const x = n(0); return x - d * Math.floor(x / d); }
    case "PI": return Math.PI;
    case "QUOTIENT": { const d = n(1); if (d === 0) fail("#DIV/0!"); return Math.trunc(n(0) / d); }
    case "CEILING": case "FLOOR": {
      const x = n(0), sig = n(1);
      if (sig === 0) return name === "CEILING" ? 0 : fail("#DIV/0!");
      if (x > 0 && sig < 0) fail("#NUM!");
      const q = x / sig, r = name === "CEILING" ? Math.ceil(q - 1e-9) : Math.floor(q + 1e-9);
      return round(r * sig, 10, "half");
    }
    // MROUND: nearest multiple, halves away from zero; number and multiple must have the same sign (else #NUM!).
    case "MROUND": {
      const x = n(0), m = n(1);
      if (m === 0) return 0;
      if (x !== 0 && Math.sign(x) !== Math.sign(m)) fail("#NUM!");
      return round(Math.sign(x) * Math.round(Math.abs(x / m) + 1e-9) * Math.abs(m), 10, "half");
    }
    // EVEN / ODD: away from zero to the next even / odd integer (EVEN(0) = 0, ODD(0) = 1).
    case "EVEN": { const x = n(0), a = Math.ceil(Math.abs(x) - 1e-9) || 0; return (x < 0 ? -1 : 1) * (a % 2 === 0 ? a : a + 1); }
    case "ODD": { const x = n(0), a = Math.ceil(Math.abs(x) - 1e-9) || 0; return (x < 0 ? -1 : 1) * (a % 2 === 1 ? a : a + 1); }
    case "GCD": case "LCM": {
      const values = numbersOf(args).map(Math.floor);
      if (values.some((v) => v < 0)) fail("#NUM!");
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      return name === "GCD" ? values.reduce((a, b) => gcd(a, b), 0) : values.reduce((a, b) => (a === 0 || b === 0 ? 0 : (a / gcd(a, b)) * b), 1);
    }
    case "FACT": { const x = Math.floor(n(0)); if (x < 0) fail("#NUM!"); let f = 1; for (let i = 2; i <= x; i++) f *= i; return f; }
    case "RAND": return Math.random();
    case "RANDBETWEEN": { const lo = Math.ceil(n(0)), hi = Math.floor(n(1)); if (lo > hi) fail("#NUM!"); return lo + Math.floor(Math.random() * (hi - lo + 1)); }
    case "SUMIF": { const test = criteriaTest(args[1] ?? null), keys = range(0).rows.flat(), sums = args[2] !== undefined ? range(2).rows.flat() : keys; return keys.reduce<number>((total, key, i) => total + (test(key) && typeof sums[i] === "number" ? (sums[i] as number) : 0), 0); }
    case "SUMIFS": { const values = range(0).rows.flat(), keep = matchingRows(1, values.length); return values.reduce<number>((total, value, i) => total + (keep[i] && typeof value === "number" ? value : 0), 0); }
    case "SUMPRODUCT": { const lists = args.map((_, i) => range(i).rows.flat()); const length = lists[0]?.length ?? 0; if (lists.some((list) => list.length !== length)) fail("#VALUE!"); let total = 0; for (let i = 0; i < length; i++) total += lists.reduce((p, list) => p * (typeof list[i] === "number" ? (list[i] as number) : 0), 1); return total; }
    // Statistical
    case "AVERAGE": { const values = numbersOf(args); return values.length ? values.reduce((a, b) => a + b, 0) / values.length : fail("#DIV/0!"); }
    case "AVERAGEIF": { const test = criteriaTest(args[1] ?? null), keys = range(0).rows.flat(), values = args[2] !== undefined ? range(2).rows.flat() : keys; const picked = keys.flatMap((key, i) => (test(key) && typeof values[i] === "number" ? [values[i] as number] : [])); return picked.length ? picked.reduce((a, b) => a + b, 0) / picked.length : fail("#DIV/0!"); }
    case "COUNT": return args.flatMap(cellsOf).filter((v) => typeof v === "number").length;
    case "COUNTA": return args.flatMap(cellsOf).filter((v) => v !== null && v !== "").length;
    case "COUNTIFS": { const length = range(0).rows.flat().length; return matchingRows(0, length).filter(Boolean).length; }
    case "AVERAGEIFS": { const values = range(0).rows.flat(), keep = matchingRows(1, values.length); const picked = values.filter((value, i): value is number => keep[i] && typeof value === "number"); return picked.length ? picked.reduce((a, b) => a + b, 0) / picked.length : fail("#DIV/0!"); }
    case "COUNTBLANK": return range(0).rows.flat().filter((v) => v === null || v === "").length;
    case "COUNTIF": { const test = criteriaTest(args[1] ?? null); return range(0).rows.flat().filter((v) => test(v)).length; }
    case "MAX": { const values = numbersOf(args); return values.length ? Math.max(...values) : 0; }
    case "MIN": { const values = numbersOf(args); return values.length ? Math.min(...values) : 0; }
    case "MEDIAN": { const values = numbersOf(args).sort((a, b) => a - b); if (!values.length) fail("#NUM!"); const mid = Math.floor(values.length / 2); return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2; }
    case "LARGE": case "SMALL": { const values = numbersOf([args[0] ?? null]).sort((a, b) => (name === "LARGE" ? b - a : a - b)); const k = n(1); return k >= 1 && k <= values.length ? values[Math.floor(k) - 1] : fail("#NUM!"); }
    case "RANK": { const value = n(0), list = numbersOf([args[1] ?? null]); if (!list.includes(value)) fail("#N/A"); const ascending = args[2] !== undefined && n(2) !== 0; return 1 + list.filter((v) => (ascending ? v < value : v > value)).length; }
    // Logical
    case "IF": return toBool(args[0] ?? false) ? (args[1] === undefined ? true : scalar(args[1])) : (args[2] === undefined ? false : scalar(args[2]));
    case "IFS": { if (args.length < 2 || args.length % 2) fail("#N/A"); for (let i = 0; i < args.length; i += 2) if (toBool(args[i])) return scalar(args[i + 1]); return fail("#N/A"); }
    case "AND": return args.flatMap(cellsOf).filter((v) => v !== null).every((v) => toBool(v));
    case "OR": return args.flatMap(cellsOf).filter((v) => v !== null).some((v) => toBool(v));
    case "NOT": return !toBool(args[0] ?? false);
    case "XOR": { const values = args.flatMap(cellsOf).filter((v) => v !== null); if (!values.length) fail("#VALUE!"); return values.filter((v) => toBool(v)).length % 2 === 1; }
    case "TRUE": return true;
    case "FALSE": return false;
    // Text
    case "CONCATENATE": return args.map((arg) => toText(arg)).join("");
    case "LEFT": return t(0).slice(0, n(1, 1));
    case "RIGHT": { const count = n(1, 1); return count <= 0 ? "" : t(0).slice(-count); }
    case "MID": return t(0).substr(Math.max(0, n(1) - 1), Math.max(0, n(2)));
    case "LEN": return t(0).length;
    case "LOWER": return t(0).toLowerCase();
    case "UPPER": return t(0).toUpperCase();
    case "PROPER": return t(0).toLowerCase().replace(/(^|[^a-z])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
    case "TRIM": return t(0).trim().replace(/ {2,}/g, " ");
    case "REPT": return t(0).repeat(Math.max(0, Math.floor(n(1))));
    case "EXACT": return t(0) === t(1);
    case "FIND": { const at = t(1).indexOf(t(0), n(2, 1) - 1); return at < 0 ? fail("#VALUE!") : at + 1; }
    case "SUBSTITUTE": { const text = t(0), from = t(1), to = t(2); if (!from) return text; if (args[3] === undefined) return text.split(from).join(to); let count = 0; return text.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), (m) => (++count === n(3) ? to : m)); }
    case "SEARCH": {
      const within = t(1), start = n(2, 1);
      if (start < 1 || start > within.length + 1) fail("#VALUE!");
      const pattern = new RegExp(t(0).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/~\*/g, "\u0000").replace(/\*/g, "[\\s\\S]*").replace(/\?/g, "[\\s\\S]").replace(/\u0000/g, "\\*"), "i");
      const found = within.slice(start - 1).search(pattern);
      return found < 0 ? fail("#VALUE!") : found + start;
    }
    case "REPLACE": { const text = t(0), start = n(1), count = n(2); if (start < 1 || count < 0) fail("#VALUE!"); return text.slice(0, start - 1) + t(3) + text.slice(start - 1 + count); }
    case "TEXT": return formatText(args[0] ?? null, t(1));
    case "CHAR": { const code = Math.floor(n(0)); return code < 1 || code > 255 ? fail("#VALUE!") : String.fromCharCode(code); }
    case "CODE": { const text = t(0); return text ? text.charCodeAt(0) : fail("#VALUE!"); }
    case "CLEAN": return t(0).replace(/[\u0000-\u001f]/g, "");
    case "FIXED": { const digits = n(1, 2), fixed = round(n(0), digits, "half"), body = Math.abs(fixed).toFixed(Math.max(0, digits)); const [whole, part] = body.split("."); const grouped = args[2] !== undefined && toBool(args[2]) ? whole : whole.replace(/\B(?=(\d{3})+(?!\d))/g, ","); return (fixed < 0 ? "-" : "") + grouped + (part ? `.${part}` : ""); }
    case "T": { const v = scalar(args[0] ?? null); return typeof v === "string" ? v : ""; }
    case "NUMBERVALUE": {
      const decimal = args[1] === undefined ? "." : t(1).charAt(0), group = args[2] === undefined ? "," : t(2).charAt(0);
      let text = t(0).replace(/\s/g, "");
      if (text === "") return 0;
      text = text.split(group).join("");
      if (decimal !== ".") text = text.split(decimal).join(".");
      const percent = (text.match(/%+$/)?.[0].length ?? 0); text = text.replace(/%+$/, "");
      return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) / 100 ** percent : fail("#VALUE!");
    }
    case "VALUE": {
      const v = scalar(args[0] ?? null);
      if (typeof v === "number") return v;
      const text = toText(v).trim().replace(/,/g, "");
      if (/^-?\d+(\.\d+)?%$/.test(text)) return Number(text.slice(0, -1)) / 100;
      if (/^\d{1,2}:\d{1,2}/.test(text)) return timeOf(text);
      return text !== "" && Number.isFinite(Number(text)) ? Number(text) : fail("#VALUE!");
    }
    // Date & Time
    case "DATEDIF": {
      const start = Math.floor(n(0)), end = Math.floor(n(1)), unit = t(2).toUpperCase();
      if (start > end) fail("#NUM!");
      const a = ymd(start), b = ymd(end);
      let months = (b.y - a.y) * 12 + (b.m - a.m);
      if (b.d < a.d) months--;
      if (unit === "D") return end - start;
      if (unit === "M") return months;
      if (unit === "Y") return Math.floor(months / 12);
      if (unit === "YM") return months % 12;
      if (unit === "MD") { const dd = b.d - a.d; return dd >= 0 ? dd : daysInMonth(b.y, b.m - 1 < 0 ? 11 : b.m - 1) - a.d + b.d; }
      if (unit === "YD") { let anniversary = serialOf(b.y, a.m, Math.min(a.d, daysInMonth(b.y, a.m))); if (anniversary > end) anniversary = serialOf(b.y - 1, a.m, Math.min(a.d, daysInMonth(b.y - 1, a.m))); return end - anniversary; }
      return fail("#NUM!");
    }
    case "WEEKDAY": {
      const day = new Date(Date.UTC(ymd(n(0)).y, ymd(n(0)).m, ymd(n(0)).d)).getUTCDay(), type = n(1, 1);
      if (type === 1) return day + 1;
      if (type === 2) return ((day + 6) % 7) + 1;
      if (type === 3) return (day + 6) % 7;
      return fail("#NUM!");
    }
    case "EDATE": case "EOMONTH": {
      const { y, m, d } = ymd(n(0)), total = m + Math.trunc(n(1));
      const ny = y + Math.floor(total / 12), nm = ((total % 12) + 12) % 12;
      return serialOf(ny, nm, name === "EOMONTH" ? daysInMonth(ny, nm) : Math.min(d, daysInMonth(ny, nm)));
    }
    case "TIME": { const secs = Math.floor(n(0)) * 3600 + Math.floor(n(1)) * 60 + Math.floor(n(2)); if (secs < 0) fail("#NUM!"); return (secs % 86400) / 86400; }
    case "HOUR": return Math.floor(secondsOfDay(timeOf(args[0] ?? null)) / 3600);
    case "MINUTE": return Math.floor((secondsOfDay(timeOf(args[0] ?? null)) % 3600) / 60);
    case "SECOND": return secondsOfDay(timeOf(args[0] ?? null)) % 60;
    case "TODAY": return Math.floor(dateToSerial(new Date()));
    case "NOW": return dateToSerial(new Date());
    case "DATE": return dateToSerial(new Date(n(0), n(1) - 1, n(2)));
    case "YEAR": return serialToDate(n(0)).getUTCFullYear();
    case "MONTH": return serialToDate(n(0)).getUTCMonth() + 1;
    case "DAY": return serialToDate(n(0)).getUTCDate();
    case "DAYS": return Math.floor(n(0)) - Math.floor(n(1));
    case "DATEVALUE": { const v = scalar(args[0] ?? null); if (typeof v !== "string") return fail("#VALUE!"); const serial = dateFromText(v); return serial === null ? fail("#VALUE!") : serial; }
    case "TIMEVALUE": { const v = scalar(args[0] ?? null); if (typeof v !== "string") return fail("#VALUE!"); const serial = timeOf(v); return serial - Math.floor(serial); }
    case "NETWORKDAYS": {
      const start = Math.floor(n(0)), end = Math.floor(n(1)), holidays = new Set(args[2] === undefined ? [] : numbersOf([args[2]]).map(Math.floor));
      const lo = Math.min(start, end), hi = Math.max(start, end);
      let count = 0; for (let day = lo; day <= hi; day++) if (isWorkday(day, holidays)) count++;
      return start <= end ? count : -count;
    }
    case "WORKDAY": {
      let day = Math.floor(n(0)); const steps = Math.trunc(n(1)), holidays = new Set(args[2] === undefined ? [] : numbersOf([args[2]]).map(Math.floor));
      const step = steps < 0 ? -1 : 1;
      for (let left = Math.abs(steps); left > 0;) { day += step; if (isWorkday(day, holidays)) left--; }
      return day;
    }
    case "YEARFRAC": return yearFrac(n(0), n(1), Math.floor(n(2, 0)));
    case "DAYS360": return days360(Math.floor(n(0)), Math.floor(n(1)), !(args[2] !== undefined && toBool(args[2])));
    case "WEEKNUM": {
      const serial = Math.floor(n(0)), type = n(1, 1), { y } = ymd(serial);
      if (type === 21) return isoWeek(serial);
      const firstDay = type === 1 || type === 17 ? 0 : type === 2 || type === 11 ? 1 : type >= 12 && type <= 16 ? type - 10 : -1;
      if (firstDay < 0) return fail("#NUM!");
      const jan1 = serialOf(y, 0, 1), jan1Day = new Date(Date.UTC(y, 0, 1)).getUTCDay();
      return Math.floor((serial - jan1 + ((jan1Day - firstDay + 7) % 7)) / 7) + 1;
    }
    case "ISOWEEKNUM": return isoWeek(Math.floor(n(0)));
    // Lookup & Reference
    case "VLOOKUP": case "HLOOKUP": {
      const table = range(1).rows, index = Math.floor(n(2)), exact = args[3] !== undefined && !toBool(args[3]);
      const vertical = name === "VLOOKUP";
      const keys = vertical ? table.map((row) => row[0]) : table[0] ?? [];
      if (index < 1 || index > (vertical ? table[0]?.length ?? 0 : table.length)) fail("#REF!");
      const at = lookupPosition(scalar(args[0] ?? null), keys, exact);
      if (at < 0) fail("#N/A");
      return (vertical ? table[at][index - 1] : table[index - 1][at]) ?? 0;
    }
    case "INDEX": { const rows = range(0).rows; const r = Math.floor(n(1)), c = Math.floor(n(2, 1)); const single = rows.length === 1 && args[2] === undefined; const value = single ? rows[0][r - 1] : rows[r - 1]?.[c - 1]; return value === undefined ? fail("#REF!") : value ?? 0; }
    case "MATCH": { const list = range(1).rows.flat(), type = args[2] === undefined ? 1 : n(2); const at = lookupPosition(scalar(args[0] ?? null), list, type === 0); return at < 0 ? fail("#N/A") : at + 1; }
    case "LOOKUP": {
      const keys = range(1).rows.flat(), results = args[2] !== undefined ? range(2).rows.flat() : keys;
      const at = lookupPosition(scalar(args[0] ?? null), keys, false);
      if (at < 0) fail("#N/A");
      return results[at] ?? fail("#N/A");
    }
    case "CHOOSE": { const i = Math.floor(n(0)); return i >= 1 && i < args.length ? scalar(args[i]) : fail("#VALUE!"); }
    // Financial
    case "PMT": { const rate = n(0), periods = n(1), pv = n(2), fv = n(3, 0), type = n(4, 0); if (rate === 0) return -(pv + fv) / periods; const f = (1 + rate) ** periods; return (-rate * (pv * f + fv)) / ((1 + rate * type) * (f - 1)); }
    case "FV": { const rate = n(0), periods = n(1), pmt = n(2), pv = n(3, 0), type = n(4, 0); if (rate === 0) return -(pv + pmt * periods); const f = (1 + rate) ** periods; return -(pv * f + (pmt * (1 + rate * type) * (f - 1)) / rate); }
    case "PV": { const rate = n(0), periods = n(1), pmt = n(2), fv = n(3, 0), type = n(4, 0); if (rate === 0) return -(fv + pmt * periods); const f = (1 + rate) ** periods; return -(fv + (pmt * (1 + rate * type) * (f - 1)) / rate) / f; }
  }
  return fail("#NAME?");
}

// ---------- parsing ----------
function tokenize(expression: string): string[] {
  const tokens: string[] = [];
  const pattern = /\s*(?:("(?:[^"]|"")*")|(\d+(?:\.\d+)?(?:E[+-]?\d+)?)|([A-Z][A-Z0-9.]*)|(<>|<=|>=)|([(),:+\-*/^&%=<>]))/giy;
  let match: RegExpExecArray | null, last = 0;
  while ((match = pattern.exec(expression))) { tokens.push(match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5]); last = pattern.lastIndex; }
  if (expression.slice(last).trim() !== "") fail("#NAME?");
  return tokens;
}

function evaluateTokens(tokens: string[], resolve: (ref: string) => Scalar, names?: Record<string, string>): Value {
  let position = 0;
  const peek = () => tokens[position];
  const next = () => tokens[position++];

  function primary(): Value {
    const token = next();
    if (token === undefined) fail("#ERROR!");
    if (token === "(") { const value = comparison(); if (next() !== ")") fail("#ERROR!"); return value; }
    if (/^\d/.test(token)) return Number(token);
    if (token.startsWith('"')) return token.slice(1, -1).replace(/""/g, '"');
    const upper = token.toUpperCase();
    if (peek() === "(") {
      next();
      if (!FUNCTIONS.has(upper) && !HIDDEN_FUNCTIONS.has(upper) && upper !== "IFERROR") fail("#NAME?");
      // ISERROR / ISNUMBER / ISTEXT / ISBLANK answer FALSE (or TRUE for ISERROR) for an error instead of passing it on.
      if (IS_FUNCTIONS.has(upper)) {
        let value: Value | FormulaError;
        const start = position;
        try { value = comparison(); } catch (error) { if (!(error instanceof FormulaError)) throw error; value = error; position = start; skipArgument(); }
        if (next() !== ")") fail("#ERROR!");
        if (value instanceof FormulaError) return upper === "ISERROR";
        const v = isRange(value) ? (value.rows[0]?.[0] ?? null) : value;
        if (upper === "ISERROR") return typeof v === "string" && ERROR_TEXT.test(v);
        if (upper === "ISNUMBER") return typeof v === "number";
        if (upper === "ISTEXT") return typeof v === "string" && !ERROR_TEXT.test(v);
        return v === null;
      }
      // IFNA: like IFERROR below, but only #N/A is replaced; any other error passes on.
      if (upper === "IFNA") {
        let first: Value | FormulaError;
        const start = position;
        try { first = comparison(); } catch (error) { if (!(error instanceof FormulaError)) throw error; first = error; position = start; skipArgument(); }
        if (next() !== ",") fail("#ERROR!");
        const fallback = comparison();
        if (next() !== ")") fail("#ERROR!");
        if (first instanceof FormulaError) return first.code === "#N/A" ? fallback : fail(first.code);
        return first === "#N/A" ? fallback : first;
      }
      // IFERROR has to see an error in its first argument rather than stop at it.
      if (upper === "IFERROR") {
        let first: Value | FormulaError;
        const start = position;
        try { first = comparison(); } catch (error) { if (!(error instanceof FormulaError)) throw error; first = error; position = start; skipArgument(); }
        if (next() !== ",") fail("#ERROR!");
        const fallback = comparison();
        if (next() !== ")") fail("#ERROR!");
        return first instanceof FormulaError ? fallback : first;
      }
      const args: Value[] = [];
      if (peek() !== ")") { args.push(comparison()); while (peek() === ",") { next(); args.push(comparison()); } }
      if (next() !== ")") fail("#ERROR!");
      return callFunction(upper, args);
    }
    if (CELL_REF.test(upper)) {
      if (peek() === ":") {
        next(); const end = next()?.toUpperCase();
        if (!end || !CELL_REF.test(end)) fail("#REF!");
        const a = parseCellRef(upper)!, b = parseCellRef(end)!;
        const rows: Scalar[][] = [];
        for (let row = Math.min(a.row, b.row); row <= Math.max(a.row, b.row); row++) {
          const line: Scalar[] = [];
          for (let col = Math.min(a.col, b.col); col <= Math.max(a.col, b.col); col++) line.push(resolve(`${columnLetters(col)}${row}`));
          rows.push(line);
        }
        return { kind: "range", rows };
      }
      return resolve(upper);
    }
    if (upper === "TRUE") return true;
    if (upper === "FALSE") return false;
    // A defined name (Formulas > Define Name) stands for its cell or range.
    const named = names && Object.entries(names).find(([name]) => name.toUpperCase() === upper)?.[1];
    if (named) {
      const [start, end = start] = named.replace(/\$/g, "").toUpperCase().split(":");
      const a = parseCellRef(start), b = parseCellRef(end);
      if (!a || !b) fail("#REF!");
      if (start === end) return resolve(start);
      const rows: Scalar[][] = [];
      for (let row = Math.min(a!.row, b!.row); row <= Math.max(a!.row, b!.row); row++) {
        const line: Scalar[] = [];
        for (let col = Math.min(a!.col, b!.col); col <= Math.max(a!.col, b!.col); col++) line.push(resolve(`${columnLetters(col)}${row}`));
        rows.push(line);
      }
      return { kind: "range", rows };
    }
    return fail("#NAME?");
  }
  // Moves past one function argument (up to its "," or ")"), after an error stopped it part way.
  function skipArgument() {
    let depth = 0;
    while (position < tokens.length) {
      const token = tokens[position];
      if (depth === 0 && (token === "," || token === ")")) return;
      if (token === "(") depth++; else if (token === ")") depth--;
      position++;
    }
  }
  function percent(): Value { let value = primary(); while (peek() === "%") { next(); value = toNumber(value) / 100; } return value; }
  function unary(): Value { if (peek() === "-") { next(); return -toNumber(unary()); } if (peek() === "+") { next(); return unary(); } return percent(); }
  function power(): Value { let value = unary(); while (peek() === "^") { next(); value = toNumber(value) ** toNumber(unary()); } return value; }
  function product(): Value {
    let value = power();
    while (peek() === "*" || peek() === "/") {
      const op = next(), right = toNumber(power()), left = toNumber(value);
      if (op === "/" && right === 0) fail("#DIV/0!");
      value = op === "*" ? left * right : left / right;
    }
    return value;
  }
  function sum(): Value { let value = product(); while (peek() === "+" || peek() === "-") { const op = next(), right = toNumber(product()); value = op === "+" ? toNumber(value) + right : toNumber(value) - right; } return value; }
  function concat(): Value { let value = sum(); while (peek() === "&") { next(); value = toText(value) + toText(sum()); } return value; }
  function comparison(): Value {
    let value = concat();
    while (["=", "<>", "<", ">", "<=", ">="].includes(peek() ?? "")) {
      const op = next(), a = scalar(value), b = scalar(concat());
      const c = compareValues(a, b);
      value = op === "=" ? c === 0 : op === "<>" ? c !== 0 : op === "<" ? c < 0 : op === ">" ? c > 0 : op === "<=" ? c <= 0 : c >= 0;
    }
    return value;
  }
  const result = comparison();
  if (position < tokens.length) fail("#ERROR!");
  return result;
}

/** Values already worked out in one recalculation, so a cell many formulas read (RANK over 200 totals) is worked out once.
 *  Error values are never kept: one can come from the depth limit, which depends on where the evaluation started. */
export type FormulaCache = Map<string, number | string>;
const cachedFormulaValue = (ref: string, formula: string, cells: SheetCells, depth: number, names: Record<string, string> | undefined, cache: FormulaCache | undefined) => {
  const hit = cache?.get(ref);
  if (hit !== undefined) return hit;
  const value = evaluateFormula(formula, cells, depth, names, cache);
  if (cache && !(typeof value === "string" && ERROR_TEXT.test(value))) cache.set(ref, value);
  return value;
};

export function evaluateFormula(formula: string, cells: SheetCells, depth = 0, names?: Record<string, string>, cache?: FormulaCache): number | string {
  if (depth > 20) return "#REF!";
  if (!formula.startsWith("=")) return formula;
  // Excel accepts lower-case references and functions (=sum(i3:i4)) and absolute references ($I$3).
  const normalized = formula.slice(1).replace(/("(?:[^"]|"")*")|[^"]+/g, (part, quoted) => (quoted ? part : part.replace(/\$/g, "").toUpperCase()));
  const resolve = (ref: string): Scalar => {
    const cell = cells[ref];
    if (!cell) return null;
    const value = cell.formula ? cachedFormulaValue(ref, cell.formula, cells, depth + 1, names, cache) : cell.value;
    if (typeof value === "string" && ERROR_TEXT.test(value)) fail(value);
    if (value === "TRUE" && cell.formula) return true;
    if (value === "FALSE" && cell.formula) return false;
    return value;
  };
  try {
    const value = scalar(evaluateTokens(tokenize(normalized), resolve, names));
    if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
    if (typeof value === "number" && !Number.isFinite(value)) return "#NUM!";
    return value === null ? 0 : value;
  } catch (error) {
    if (error instanceof FormulaError) return error.code;
    return "#ERROR!";
  }
}

export function computedCellValue(ref: string, cells: SheetCells, names?: Record<string, string>, cache?: FormulaCache): number | string | null {
  const cell = cells[ref];
  if (!cell) return null;
  if (cell.formula) return cachedFormulaValue(ref, cell.formula, cells, 0, names, cache);
  return cell.value;
}

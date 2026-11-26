// Daftar ekspresi uji konformansi: simulator VBA vs Excel asli (regional Indonesia).
// Tiap ekspresi dijalankan DI KEDUA sisi lewat fungsi K_<id>() yang dihasilkan generator.
// `unverified: true` = perilaku yang saya ragukan; wajib dicocokkan dengan Excel asli sebelum dipercaya.
export const CASES = [
  // --- aritmetika ---
  ['a01', '7 \\ 2'], ['a02', '-7 \\ 2'], ['a03', '7 \\ -2'], ['a04', '7 Mod 3'], ['a05', '-7 Mod 3'], ['a06', '7 Mod -3'], ['a07', '7.6 Mod 2'],
  ['a08', '2 ^ 10'], ['a09', '2 ^ 0.5'], ['a10', '-2 ^ 2'], ['a11', '10 / 4'], ['a12', '1 / 3'], ['a13', '0.1 + 0.2'], ['a14', '(0.1 + 0.2) = 0.3'],
  ['a15', '5 \\ 0'], ['a16', '5 / 0'], ['a17', '5 Mod 0'],
  // --- pembulatan ---
  ['r01', 'Round(2.5)'], ['r02', 'Round(3.5)'], ['r03', 'Round(-2.5)'], ['r04', 'Round(0.5)'], ['r05', 'Round(1.5)'], ['r06', 'Round(2.675, 2)', true],
  ['r07', 'Round(1.005, 2)', true], ['r08', 'Round(12.5)'], ['r09', 'Round(1234.5678, -2)', true], ['r10', 'CInt(2.5)'], ['r11', 'CInt(3.5)'], ['r12', 'CLng(-2.5)'],
  ['r13', 'Int(-2.5)'], ['r14', 'Fix(-2.5)'], ['r15', 'Int(2.9)'], ['r16', 'Sgn(-3)'], ['r17', 'Abs(-4.5)'],
  // --- konversi angka <-> teks (regional Indonesia) ---
  ['c01', 'CStr(1.5)'], ['c02', 'CStr(1234567.891)'], ['c03', 'CStr(0.00001)', true], ['c04', 'CStr(1E15)', true], ['c05', 'CStr(123456789012345)', true],
  ['c06', 'CDbl("1,5")'], ['c07', 'CDbl("1.234,5")'], ['c08', 'CDbl("10.5")', true], ['c09', 'CDbl("1.234")', true], ['c10', 'CDbl("abc")'],
  ['c11', 'CInt("12abc")'], ['c12', 'CLng("")'], ['c13', 'Val("12abc")'], ['c14', 'Val("")'], ['c15', 'Val("&H10")', true], ['c16', 'Val("1,5")'], ['c17', 'Val(" 3.5")'],
  ['c18', 'CBool("1")'], ['c19', 'CBool("abc")'], ['c20', 'CBool(0)'], ['c21', 'CBool("True")'], ['c22', 'CStr(True)'], ['c23', 'CStr(Empty)'],
  // --- IsNumeric ---
  ['n01', 'IsNumeric("")'], ['n02', 'IsNumeric(" ")', true], ['n03', 'IsNumeric("12")'], ['n04', 'IsNumeric("1.5")', true], ['n05', 'IsNumeric("1,5")'], ['n06', 'IsNumeric("1.234,5")', true],
  ['n07', 'IsNumeric("1e3")'], ['n08', 'IsNumeric("&H10")', true], ['n09', 'IsNumeric("$5")', true], ['n10', 'IsNumeric(True)', true], ['n11', 'IsNumeric(Empty)', true],
  ['n12', 'IsNumeric("5-")', true], ['n13', 'IsNumeric("(5)")', true], ['n14', 'IsNumeric(DateSerial(2026, 1, 1))', true],
  // --- teks ---
  ['t01', 'Mid("abcdef", 3)'], ['t02', 'Mid("abcdef", 3, 2)'], ['t03', 'Mid("abc", 5)'], ['t04', 'Left("abc", 0)'], ['t05', 'Left("abc", 10)'], ['t06', 'Right("abc", 5)'],
  ['t07', 'InStr("abcabc", "c")'], ['t08', 'InStr(4, "abcabc", "c")'], ['t09', 'InStr("abc", "")'], ['t10', 'InStr("", "a")'], ['t11', 'Replace("aaa", "a", "b")'],
  ['t12', 'Replace("abc", "", "x")', true], ['t13', 'Trim("  a  b  ")'], ['t14', 'Len(12345)'], ['t15', 'Len(1.50)'], ['t16', 'StrReverse("abc")'], ['t17', 'Space(3) & "|"'],
  ['t18', 'String(3, "xy")'], ['t19', 'Chr(65) & Asc("a")'], ['t20', 'UBound(Split("a,b,c", ","))'], ['t21', 'UBound(Split("", ","))', true], ['t22', 'Join(Split("a b c"), "-")'],
  ['t23', 'UBound(Array(1, 2, 3))'], ['t24', 'LBound(Array(1, 2))'], ['t25', 'InStrRev("abcabc", "b")'],
  // --- perbandingan & operator campuran ---
  ['p01', '"a" < "B"'], ['p02', '"abc" = "ABC"'], ['p03', '"abc" < "abd"'], ['p04', 'StrComp("a", "A")'], ['p05', 'StrComp("a", "A", vbTextCompare)'], ['p06', '"10" < "9"'],
  ['p07', '10 < "9"', true], ['p08', '"abc" > 5'], ['p09', 'Empty = 0'], ['p10', 'Empty = ""'], ['p11', '"" = 0', true], ['p12', '"5" + 3'], ['p13', '"5" & 3'], ['p14', '"a" + "b"'],
  ['p15', '"5" + "3"'], ['p16', 'True + 1'], ['p17', 'True & "x"'], ['p18', 'Not 5'], ['p19', '5 And 3'], ['p20', '5 Or 3'], ['p21', 'Not True'], ['p22', '5 Xor 3'],
  ['p23', 'IIf(1 > 2, "a", "b")'], ['p24', 'Choose(2, "x", "y", "z")'],
  // --- Format ---
  ['f01', 'Format(1234.5, "#,##0.00")'], ['f02', 'Format(0.256, "0.0%")'], ['f03', 'Format(5, "000")'], ['f04', 'Format(1234567, "#,##0")'], ['f05', 'Format(-1234.5, "#,##0.00")'],
  ['f06', 'Format(0, "#,##0.00")'], ['f07', 'Format(0.5, "0")', true], ['f08', 'Format(1.5, "0")', true], ['f09', 'Format(2.5, "0")', true], ['f10', 'Format(1234.5)'], ['f11', 'Format(True)'],
  ['f12', 'Format(DateSerial(2026, 3, 5), "dd/mm/yyyy")'], ['f13', 'Format(DateSerial(2026, 3, 5), "d mmm yyyy")', true], ['f14', 'Format(DateSerial(2026, 3, 5), "dddd")', true],
  ['f15', 'Format(DateSerial(2026, 3, 5), "mmmm yyyy")', true], ['f16', 'Format(0.5, "#.##")', true], ['f17', 'Format(1234.567, "0.0")'],
  // --- tanggal ---
  ['d01', 'CStr(DateSerial(2026, 1, 5))'], ['d02', 'Weekday(DateSerial(2026, 1, 1))'], ['d03', 'Weekday(DateSerial(2026, 1, 1), vbMonday)'], ['d04', 'CStr(DateAdd("m", 1, DateSerial(2026, 1, 31)))'],
  ['d05', 'DateDiff("m", DateSerial(2025, 11, 30), DateSerial(2026, 2, 1))'], ['d06', 'DateDiff("yyyy", DateSerial(2025, 12, 31), DateSerial(2026, 1, 1))'],
  ['d07', 'DateDiff("ww", DateSerial(2026, 1, 3), DateSerial(2026, 1, 5))', true], ['d08', 'DateDiff("q", DateSerial(2026, 3, 31), DateSerial(2026, 4, 1))'],
  ['d09', 'CStr(DateSerial(2026, 14, 1))'], ['d10', 'CStr(DateSerial(2026, 3, 0))'], ['d11', 'Month(DateSerial(2026, 2, 30))'], ['d12', 'MonthName(2)', true], ['d13', 'WeekdayName(1)', true],
  ['d14', 'CLng(DateSerial(2026, 1, 1))'], ['d15', 'CStr(CDate("2026-02-03"))', true], ['d16', 'CStr(CDate("03/02/2026"))', true], ['d17', 'CStr(DateValue("31/12/2025"))', true],
  ['d18', 'CStr(DateValue("12/31/2025"))', true], ['d19', 'DateDiff("d", DateSerial(2026, 1, 1), DateSerial(2026, 3, 1))'], ['d20', 'CStr(DateAdd("yyyy", 1, DateSerial(2024, 2, 29)))'],
].map(([id, expr, unverified]) => ({ id, expr, unverified: !!unverified }));

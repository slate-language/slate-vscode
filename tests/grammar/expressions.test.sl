// SYNTAX TEST "source.slate" "expressions: literals, strings, operators, control words, imports"

// slate/examples/modules.sl, sluice/api.sl, lath -- the three specifiers
import { segments, fit } from "./route.sl"
// <------ keyword.control.import.slate
//       ^^^^^^^^ variable.other.readwrite.alias.slate
//                       ^^^^ keyword.control.from.slate
//                            ^^^^^^^^^^^^ string.quoted.double.slate
import * as util from "./util.sl"
//     ^ constant.language.import-export-all.slate
//       ^^ keyword.control.as.slate
import { date, now } from slate:time
//                        ^^^^^^^^^^ entity.name.namespace.slate
import { domHost } from lath/dom
//                      ^^^^^^^^ entity.name.namespace.slate
import { double, greeting as hi } from "./util.sl"
//                        ^^ keyword.control.as.slate
//                           ^^ variable.other.readwrite.alias.slate
import tokens from "./tokens.css"
//     ^^^^^^ variable.other.readwrite.alias.slate
//            ^^^^ keyword.control.from.slate
import { createElement, Fragment, mount, hydrate, html, flush, stringHost, useState,
         useEffect }
//       ^^^^^^^^^ meta.import.slate variable.other.readwrite.alias.slate
    from lath
//  ^^^^ keyword.control.from.slate
//       ^^^^ entity.name.namespace.slate
val after = 1
// <--- storage.type.slate

// slate/docs/reference/lexical.md -- literals
print(null, true, false)
//    ^^^^ constant.language.null.slate
//          ^^^^ constant.language.boolean.slate
print(42, -7, 1_000_000)
//    ^^ constant.numeric.decimal.slate
//            ^^^^^^^^^ constant.numeric.decimal.slate
print(0xff, 0b1011, 0o17)
//    ^^^^ constant.numeric.hex.slate
//          ^^^^^^ constant.numeric.binary.slate
//                  ^^^^ constant.numeric.octal.slate
print(3.14, 2e10, 1e-3)
//    ^^^^ constant.numeric.decimal.real.slate
//          ^^^^ constant.numeric.decimal.real.slate
//                ^^^^ constant.numeric.decimal.real.slate
print([1, 2, 3], [0; 5])
//                 ^ punctuation.separator.semicolon.slate
print(0..<3, 1..10)
//     ^^^ keyword.operator.range.slate
//            ^^ keyword.operator.range.slate
//              ^^ constant.numeric.decimal.slate

// slate/tests/lang/stringlength.sl -- `by` steps a range
    assertEq("日a本b語"[0..<5 by 2], "日本語")
//                         ^^ keyword.operator.expression.by.slate
grow(n, by = 10) -> integer
//      ^^ variable.other.readwrite.slate

// slate/examples/text.sl -- strings and holes
print(s"$w by $h" == s"${w} by ${h}")
//    ^ storage.type.string.slate
//     ^ punctuation.definition.string.begin.slate
//      ^ punctuation.definition.template-expression.begin.slate
//       ^ variable.other.readwrite.slate
//         ^^^^ string.interpolated.slate
//                ^^ keyword.operator.comparison.slate
//                   ^ storage.type.string.slate
//                     ^^ punctuation.definition.template-expression.begin.slate
//                       ^ variable.other.readwrite.slate
//                        ^ punctuation.definition.template-expression.end.slate
print(s"costs 5$", s"$$")
//    ^^^^^^^^^^^ string.interpolated.slate
//                   ^^ constant.character.escape.dollar.slate
print(s"${point.x}")
//             ^ punctuation.accessor.slate
//              ^ variable.other.property.slate
print(s"${ { a: 1 }.a } and ${xs.map(x -> s"<${x}>")}")
//           ^ variable.other.property.key.slate
//                    ^ punctuation.definition.template-expression.end.slate
//                                        ^ string.interpolated.slate storage.type.string.slate
//                                           ^ string.interpolated.slate string.interpolated.slate
//                                             ^ variable.other.readwrite.slate
//                                                  ^ punctuation.definition.template-expression.end.slate
//                                                   ^ punctuation.definition.string.end.slate

// slate/tests/js/p20.sl -- escapes
print(regex("^b", "m").test("a\rb"), regex("^b", "m").test("a\u{2028}b"))
//                            ^^ constant.character.escape.slate
//                                                           ^^^^^^^^ constant.character.escape.slate
print("tab\there", "quote\"d", "\\d+", "\x41\U0001F600")
//        ^^ constant.character.escape.slate
//                       ^^ constant.character.escape.slate
//                              ^^ constant.character.escape.slate
//                                      ^^^^ constant.character.escape.slate
//                                          ^^^^^^^^^^ constant.character.escape.slate
print("not \q an escape")
//         ^^ invalid.illegal.escape.slate
val prose = "a string may
//          ^^^^^^^^^^^^^ string.quoted.double.slate
span lines"
// <---------- string.quoted.double.slate
val sAlone = s + 1
//           ^ variable.other.readwrite.slate

// slate/tests/lang/numbers.sl, slate/tests/lang/assign.sl -- operators
quotient \= 5
//       ^^ keyword.operator.assignment.compound.slate
topAbsent ??= "written"
//        ^^^ keyword.operator.assignment.compound.slate
    assertEq((1 << 100) | 1, 1267650600228229401496703205377)
//              ^^ keyword.operator.bitwise.slate
//                      ^ keyword.operator.bitwise.slate
val n = 10 \ 0 catch e -> -1
//         ^ keyword.operator.arithmetic.slate
//             ^^^^^ keyword.control.flow.slate
//                     ^^ storage.type.function.arrow.slate
print(a ?? b || c, !done && n >= 2, i++, --j)
//      ^^ keyword.operator.logical.slate
//           ^^ keyword.operator.logical.slate
//                 ^ keyword.operator.logical.slate
//                       ^^ keyword.operator.logical.slate
//                            ^^ keyword.operator.comparison.slate
//                                   ^^ keyword.operator.increment.slate
//                                       ^^ keyword.operator.increment.slate
print(t.add?.(1), t["add"]?.(2), t?.add(3), t?.["add"](4))
//         ^^ punctuation.accessor.optional.slate
//                        ^^ punctuation.accessor.optional.slate
//                                ^^ punctuation.accessor.slate
//                                  ^^^ entity.name.function.member.slate

// slate/docs/reference/lexical.md -- a keyword may name a field
val o = { with: 1, if: 2, match: 3 }
//        ^^^^ variable.other.property.key.slate
//                 ^^ variable.other.property.key.slate
print(o.with, o.if, (o with { if: 9 }).if)
//      ^^^^ variable.other.property.slate
//              ^^ variable.other.property.slate
//                     ^^^^ keyword.operator.expression.slate
//                                     ^^ variable.other.property.slate

// slate/examples/tour.sl -- labels, loops, `with`, slices
first_pair_over(limit)
    'search for a in [1, 2, 3]
//  ^ punctuation.definition.label.slate
//  ^^^^^^^ entity.name.label.slate
//          ^^^ keyword.control.loop.slate
        for b in [1, 2, 3]
            if a * b > limit then break 'search [a, b]
//                           ^^^^ keyword.control.conditional.slate
//                                ^^^^^ keyword.control.flow.slate
//                                      ^^^^^^^ entity.name.label.slate
    else
        null
end first_pair_over
print(base with { size: 9 })
//         ^^^^ keyword.operator.expression.slate
loop
// <---- keyword.control.loop.slate
    if n == 2 then break
while i < 2
// <----- keyword.control.loop.slate
    i = i + 1

// slate/examples/generators.sl -- `for await`, `yield`
async watch()
    for await x in squares(counter(3))
//      ^^^^^ keyword.control.flow.slate
//                 ^^^^^^^ entity.name.function.call.slate
        yield x
//      ^^^^^ keyword.control.flow.slate

// slate/examples/match.sl, patterns.md -- match, patterns, `is`
sum_pair(xs) = xs match
//                ^^^^^ keyword.control.conditional.slate
    [first, ...rest] -> first + sum_pair(rest)
//          ^^^ keyword.operator.spread.slate
//                   ^^ storage.type.function.arrow.slate
    p @ { x: 0, y } -> p
//    ^ keyword.operator.at.slate
    _ -> 0
print(v is number, v is not string, v is 1 | 3 | 5)
//      ^^ keyword.operator.expression.slate
//         ^^^^^^ support.type.primitive.slate
//                   ^^ keyword.operator.expression.is.slate
//                      ^^^ keyword.operator.expression.not.slate
//                          ^^^^^^ support.type.primitive.slate
print(-4 is ..0, 4 is 3..)
//          ^^ keyword.operator.range.slate

// slate/docs/reference/faults.md -- try / catch with a pattern and a guard
look(n)
    try
//  ^^^ keyword.control.flow.slate
        print(risky(n))
    catch { message: "empty" }
//  ^^^^^ keyword.control.flow.slate
//          ^^^^^^^ variable.other.property.key.slate
        print("nothing there")
    catch e if e.message == "too big"
//          ^^ keyword.control.conditional.slate
        throw e
//      ^^^^^ keyword.control.flow.slate

// slate/tests/lang/placeholders.sl -- lambdas, `_`, block lambdas
    assertEq(map([1, 2, 3], _ * 2), [2, 4, 6])
//                          ^ variable.other.readwrite.slate
val add = (a, b) -> a + b
//               ^^ storage.type.function.arrow.slate
forEach([1, 2, 3], x ->
//                   ^^ storage.type.function.arrow.slate
    val doubled = x * 2
    print(x, doubled))
val undefinedRead = o.missing ?? undefined
//                               ^^^^^^^^^ constant.language.null.slate

// the type words are ordinary names where a call follows
print(string(i), number("3"))
//    ^^^^^^ entity.name.function.call.slate
//               ^^^^^^ entity.name.function.call.slate

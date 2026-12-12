// SYNTAX TEST "source.slate" "declarations: functions, clauses, classes, data, types, actors"

// slate/docs/reference/functions.md
double(x) = x * 2
// <------ entity.name.function.slate
//        ^ keyword.operator.assignment.slate

// slate/examples/tour.sl -- a block definition closed by `end <name>`
find_first(xs, wanted)
    for i in 0..<xs.length do
//  ^^^ keyword.control.loop.slate
//        ^^ keyword.control.loop.slate
//            ^^^ keyword.operator.range.slate
//                 ^ punctuation.accessor.slate
//                  ^^^^^^ variable.other.property.slate
//                         ^^ keyword.control.loop.slate
        if xs[i] == wanted then break i
//      ^^ keyword.control.conditional.slate
//                         ^^^^ keyword.control.conditional.slate
//                              ^^^^^ keyword.control.flow.slate
    else
//  ^^^^ keyword.control.conditional.slate
        -1
//      ^ keyword.operator.arithmetic.slate
//       ^ constant.numeric.decimal.slate
end find_first
// <--- keyword.control.end.slate
//  ^^^^^^^^^^ entity.name.function.slate

// slate/tests/lang/clauses.sl -- clauses and guards
fact(0) = 1
// <---- entity.name.function.slate
//   ^ constant.numeric.decimal.slate
classify(n)
    | n < 0 = "negative"
//  ^ keyword.operator.guard.slate
//      ^ keyword.operator.comparison.slate
//          ^ keyword.operator.assignment.slate
classify(_) = "large"
// <-------- entity.name.function.slate
fib(n) | n < 2 = n
// <--- entity.name.function.slate
//     ^ keyword.operator.bitwise.slate

// slate/docs/reference/functions.md -- a type parameter and a signature
first[T](xs: array of T) -> T = xs[0]
// <----- entity.name.function.slate
//    ^ entity.name.type.slate
//       ^^ variable.other.property.key.slate
//           ^^^^^ support.type.primitive.slate
//                 ^^ keyword.operator.expression.of.slate
//                       ^^ storage.type.function.arrow.slate
grow(n: integer, by = 10) -> integer
// <---- entity.name.function.slate
//      ^^^^^^^ support.type.primitive.slate
//               ^^ variable.other.readwrite.slate
//                           ^^^^^^^ support.type.primitive.slate

// sluice/api.sl -- export, a result type, and a block body
export makeApi(options: object) -> object
// <------ storage.modifier.export.slate
//     ^^^^^^^ entity.name.function.slate
    var routes = []
//  ^^^ storage.type.slate
//      ^^^^^^ variable.other.declaration.slate

// slate/examples/files.sl -- `async` in front of a block definition
async main()
// <----- storage.modifier.async.slate
//    ^^^^ entity.name.function.slate
    val r = await readFile("x")
//          ^^^^^ keyword.control.flow.slate
//                ^^^^^^^^ entity.name.function.call.slate

// slate/docs/reference/functions.md -- contracts
withdraw(balance, amount)
    require amount > 0
//  ^^^^^^^ keyword.control.contract.slate
    ensure result >= 0
//  ^^^^^^ keyword.control.contract.slate
    balance - amount

// slate/examples/classes.sl
class Square from Shape
// <----- storage.type.class.slate
//    ^^^^^^ entity.name.type.class.slate
//           ^^^^ storage.modifier.extends.slate
//                ^^^^^ entity.other.inherited-class.slate
    val sides = 4
//  ^^^ storage.type.slate
    var side

    name(self) = "square"
//  ^^^^ entity.name.function.slate
//       ^^^^ variable.language.self.slate

    area(self) = self.side * self.side
//  ^^^^ entity.name.function.slate
//                    ^^^^ variable.other.property.slate

// slate/docs/reference/classes.md -- a constructor, properties, `is` in the header
class Rect
    new(var w, var h)
//  ^^^ entity.name.function.constructor.slate
//      ^^^ storage.type.slate
//          ^ variable.other.declaration.slate
        if w < 0 || h < 0 then throw "a side cannot be negative"
//               ^^ keyword.operator.logical.slate
//                             ^^^^^ keyword.control.flow.slate

    get area(self) = self.w * self.h
//  ^^^ storage.type.property.slate
//      ^^^^ entity.name.function.slate
    set width(self, v)
//  ^^^ storage.type.property.slate
//      ^^^^^ entity.name.function.slate
        self.w = v

class Pen is Drawable
//        ^^ keyword.operator.expression.is.slate
//           ^^^^^^^^ entity.name.type.slate
    draw(self) = "pen with " + self.ink

// slate/examples/data.sl
data Shape
// <---- storage.type.data.slate
//   ^^^^^ entity.name.type.data.slate
    Circle(r)
//  ^^^^^^ entity.name.type.slate
    Rect(w, h)
    Empty
//  ^^^^^ entity.name.type.slate

    area(self) = self match
//  ^^^^ entity.name.function.slate
//                    ^^^^^ keyword.control.conditional.slate
        Circle(r) -> 3 * r * r
//      ^^^^^^ entity.name.type.slate
//                ^^ storage.type.function.arrow.slate
        Empty -> 0

// slate/tests/lang/types.sl
type Pair[A, B] = { first: A, second: B }
// <---- storage.type.type.slate
//   ^^^^ entity.name.type.alias.slate
//        ^ entity.name.type.parameter.slate
//                  ^^^^^ variable.other.property.key.slate
type MaybeFn = (integer -> integer) | null
//              ^^^^^^^ support.type.primitive.slate
//                      ^^ storage.type.function.arrow.slate
//                                  ^ keyword.operator.bitwise.slate
//                                    ^^^^ constant.language.null.slate
type Tags = array of string
//          ^^^^^ support.type.primitive.slate
//                ^^ keyword.operator.expression.of.slate
//                   ^^^^^^ support.type.primitive.slate

// slate/docs/reference/opaque-types.md
opaque type UserId = string
// <------ storage.modifier.opaque.slate
//     ^^^^ storage.type.type.slate
//          ^^^^^^ entity.name.type.alias.slate

// slate/tests/mods/claim_lib.sl -- an assertion predicate
export ensureBox(v: any) -> asserts v is Box =
//     ^^^^^^^^^ entity.name.function.slate
//                  ^^^ support.type.primitive.slate
//                                    ^^ keyword.operator.expression.slate
//                                       ^^^ entity.name.type.slate

// slate/tests/js/p38.sl
actor Ledger
// <----- storage.type.class.slate
//    ^^^^^^ entity.name.type.class.slate
    on record(self, amount, note)
//  ^^ storage.type.handler.slate
//     ^^^^^^ entity.name.function.slate
        self.entries.push({ amount: amount, note: note })
//                   ^^^^ entity.name.function.member.slate
//                          ^^^^^^ variable.other.property.key.slate

// slate/docs/reference/external.md
external clipboard = "navigator.clipboard"
// <-------- storage.type.external.slate
//       ^^^^^^^^^ variable.other.declaration.slate

// slate/tests/lang/using.sl
read() =
    using a = made(log, "a")
//  ^^^^^ storage.type.using.slate
//        ^ variable.other.declaration.slate

// slate/examples/testing.sl -- an annotation marks the definition below it
@test
// <- punctuation.definition.annotation.slate
//^^^ storage.type.annotation.slate
clamp_lifts_a_small_number_to_the_floor() =
// <--------------------------------------- entity.name.function.slate
    assertEq(clamp(-3), floor)

@test
async a_missing_file_answers_rather_than_raising()
// <----- storage.modifier.async.slate
//    ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ entity.name.function.slate
    assert(true)

// a statement that is a call is not a definition
print(double(21))
// <----- entity.name.function.call.slate

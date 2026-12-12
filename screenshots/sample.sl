// Excerpts from slate/examples/tour.sl, data.sl, text.sl, testing.sl and tests/lang/clauses.sl.

import { args, exit } from slate:process
import { segments, fit } from "./route.sl"

val name = "slate"
var n = 0

// A function has no keyword: the shape is what identifies it.
double(x) = x * 2

grade(mark)
    if mark >= 90
        "A"
    elif mark >= 80
        "B"
    else
        "C"

classify(0) = "zero"
classify(n)
    | n < 0 = "negative"
    | n < 10 = "small"
classify(_) = "large"

data Shape
    Circle(r)
    Rect(w, h)
    Empty

    area(self) = self match
        Circle(r) -> 3 * r * r
        Rect(w, h) -> w * h
        Empty -> 0

    describe(self) = s"${self.name()} of ${self.area()}"

class Square from Shape
    val sides = 4
    var side: integer = 1

    get area(self) = self.side * self.side

first_pair_over(limit)
    'search for a in [1, 2, 3]
        for b in [1, 2, 3]
            if a * b > limit then break 'search [a, b]
    else
        null
end first_pair_over

print(s"$name by $n", 0xff, 1_000_000, 2.5e-3, "tab\there", 0..<10 by 2)
print(base with { size: 9 }, v is not string, o?.field ?? "none")

@test
async a_missing_file_answers_rather_than_raising() =
    val r = await readFile("nothing-here.txt")

    assert(!r.ok, "a file that is not there answers a result")

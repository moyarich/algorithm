"""Record execution steps for the course's Python examples."""
import json
import sys
from copy import deepcopy
from pathlib import Path

EXAMPLES = Path(__file__).resolve().parents[1] / "src" / "course-examples"


def call(name, arguments, mutated=False):
    def setup(namespace):
        inputs = deepcopy(arguments)

        def run():
            result = namespace[name](*inputs)
            return inputs[0] if mutated else result
        return run
    return setup


def trie_case(query):
    def setup(namespace):
        trie = namespace["Trie"]()
        for word in ("car", "card", "cat"):
            trie.insert(word)
        return lambda: trie.contains(query)
    return setup


def prefix_case(values, left, right):
    def setup(namespace):
        return lambda: namespace["range_sum"](namespace["build_prefix"](values), left, right)
    return setup


CASES = {
    "arrays-and-strings": [
        ("[0, 3, 0, 1, 0, 2]", call("move_zeroes", ([0, 3, 0, 1, 0, 2],), True), [3, 1, 2, 0, 0, 0]),
        ("[4, 5]", call("move_zeroes", ([4, 5],), True), [4, 5]),
    ],
    "hash-maps-and-sets": [
        ("[8, 3, 5, 2], target 10", call("two_sum", ([8, 3, 5, 2], 10)), (0, 3)),
        ("[4, 4], target 8", call("two_sum", ([4, 4], 8)), (0, 1)),
    ],
    "binary-search": [
        ("[1, 3, 3, 6, 9], target 3", call("lower_bound", ([1, 3, 3, 6, 9], 3)), 1),
        ("[1, 3, 3, 6, 9], target 10", call("lower_bound", ([1, 3, 3, 6, 9], 10)), 5),
    ],
    "sorting-algorithms": [
        ("[4, 2, 2, 1]", call("insertion_sort", ([4, 2, 2, 1],), True), [1, 2, 2, 4]),
        ("[1, 2, 3]", call("insertion_sort", ([1, 2, 3],), True), [1, 2, 3]),
    ],
    "tries-and-prefix-search": [
        ("Search for 'car' in {car, card, cat}", trie_case("car"), True),
        ("Search for 'ca' in {car, card, cat}", trie_case("ca"), False),
    ],
    "two-pointers": [
        ("[1, 2, 4, 7, 11], target 9", call("find_pair", ([1, 2, 4, 7, 11], 9)), (1, 3)),
        ("[1, 2, 4], target 8", call("find_pair", ([1, 2, 4], 8)), None),
    ],
    "prefix-sums": [
        ("[2, -1, 4, 3, -2], range [1, 4)", prefix_case([2, -1, 4, 3, -2], 1, 4), 6),
        ("[2, -1, 4, 3, -2], range [0, 3)", prefix_case([2, -1, 4, 3, -2], 0, 3), 5),
    ],
    "sliding-window": [
        ("[2, -1, 4, 3, -2], window 3", call("max_window_sum", ([2, -1, 4, 3, -2], 3)), 6),
        ("[-4, -2, -3], window 2", call("max_window_sum", ([-4, -2, -3], 2)), -5),
    ],
}


def display(value):
    if hasattr(value, "children") and hasattr(value, "terminal"):
        return f"Trie(children={list(value.children)!r}, terminal={value.terminal!r})"
    return repr(value)


def record(source, run):
    steps = []

    def trace(frame, event, arg):
        if frame.f_code.co_filename != str(source):
            return None
        if event in ("line", "return"):
            variables = {name: display(value) for name, value in frame.f_locals.items()}
            if event == "return":
                variables["return"] = display(arg)
            steps.append({"line": frame.f_lineno, "variables": variables})
        return trace

    sys.settrace(trace)
    try:
        result = run()
    finally:
        sys.settrace(None)
    return steps, result


def main():
    traces = {}
    for name, examples in CASES.items():
        source = EXAMPLES / f"{name}.py"
        namespace = {"__name__": name}
        exec(compile(source.read_text(), str(source), "exec"), namespace)
        traces[name] = []
        for label, setup, expected in examples:
            steps, result = record(source, setup(namespace))
            assert result == expected, (name, label, result)
            assert steps, (name, label)
            traces[name].append({"label": label, "steps": steps, "result": display(result)})
    (EXAMPLES / "traces.json").write_text(json.dumps(traces, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()

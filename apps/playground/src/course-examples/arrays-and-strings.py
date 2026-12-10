def move_zeroes(values):
    write = 0
    for value in values:
        if value != 0:
            values[write] = value
            write += 1

    for index in range(write, len(values)):
        values[index] = 0

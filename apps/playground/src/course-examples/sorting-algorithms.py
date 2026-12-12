def insertion_sort(values):
    for index in range(1, len(values)):
        value = values[index]
        position = index
        while position > 0 and values[position - 1] > value:
            values[position] = values[position - 1]
            position -= 1
        values[position] = value

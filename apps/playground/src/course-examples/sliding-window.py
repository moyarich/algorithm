def max_window_sum(values, size):
    if not 1 <= size <= len(values):
        raise ValueError("Window size must be between 1 and the list length")

    current = sum(values[index] for index in range(size))
    best = current
    for right in range(size, len(values)):
        current += values[right] - values[right - size]
        best = max(best, current)
    return best

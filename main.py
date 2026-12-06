import csv
import random


MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]


def monthly_random_finances(min_value, max_value):
    """Create one random income and expense entry for each month."""
    finances = []
    for month in MONTHS:
        income = random.randint(min_value, max_value)
        expense = random.randint(min_value, max_value)
        finances.append({
            "month": month,
            "income": income,
            "expense": expense,
            "savings": income - expense,
        })
    return finances


def get_range():
    """Ask until the user enters a valid, non-negative range."""
    while True:
        min_input = input("Minimum amount [10]: ").strip()
        max_input = input("Maximum amount [5000]: ").strip()

        try:
            min_value = 10 if min_input == "" else int(min_input)
            max_value = 5000 if max_input == "" else int(max_input)
        except ValueError:
            print("Please enter whole numbers only, or press Enter for the defaults.")
            continue

        if min_value < 0 or max_value < 0:
            print("Amounts cannot be negative. Please try again.")
            continue
        if min_value > max_value:
            print("The minimum cannot be greater than the maximum. Please try again.")
            continue

        return min_value, max_value


def format_usd(amount):
    if amount < 0:
        return f"-${abs(amount):,}"
    return f"${amount:,}"


def print_table(finances):
    """Print the monthly figures as a USD table."""
    headers = ("Month", "Income (USD)", "Expense (USD)", "Savings (USD)")
    rows = [
        (
            item["month"],
            format_usd(item["income"]),
            format_usd(item["expense"]),
            format_usd(item["savings"]),
        )
        for item in finances
    ]
    widths = [
        max(len(headers[index]), *(len(row[index]) for row in rows))
        for index in range(len(headers))
    ]

    def format_row(row):
        return "| " + " | ".join(
            value.ljust(widths[index]) for index, value in enumerate(row)
        ) + " |"

    border = "+-" + "-+-".join("-" * width for width in widths) + "-+"
    print(border)
    print(format_row(headers))
    print(border)
    for row in rows:
        print(format_row(row))
    print(border)


def save_csv(finances):
    """Write the monthly figures to finances.csv."""
    with open("finances.csv", "w", newline="", encoding="utf-8") as csv_file:
        writer = csv.DictWriter(
            csv_file,
            fieldnames=("month", "income", "expense", "savings"),
        )
        writer.writeheader()
        writer.writerows(finances)


def print_summary(finances):
    total_income = sum(item["income"] for item in finances)
    total_expense = sum(item["expense"] for item in finances)
    total_savings = sum(item["savings"] for item in finances)
    highest_savings = max(item["savings"] for item in finances)
    lowest_savings = min(item["savings"] for item in finances)
    highest_months = [
        item["month"] for item in finances if item["savings"] == highest_savings
    ]
    lowest_months = [
        item["month"] for item in finances if item["savings"] == lowest_savings
    ]

    print("\nAnnual totals")
    print(f"Total income:   {format_usd(total_income)}")
    print(f"Total expense:  {format_usd(total_expense)}")
    print(f"Total savings:  {format_usd(total_savings)}")
    print(
        f"Highest savings: {', '.join(highest_months)} "
        f"({format_usd(highest_savings)})"
    )
    print(
        f"Lowest savings:  {', '.join(lowest_months)} "
        f"({format_usd(lowest_savings)})"
    )


def main():
    min_value, max_value = get_range()
    finances = monthly_random_finances(min_value, max_value)
    print_table(finances)
    print_summary(finances)
    save_csv(finances)
    print("\nMonthly data saved to finances.csv.")


if __name__ == "__main__":
    main()

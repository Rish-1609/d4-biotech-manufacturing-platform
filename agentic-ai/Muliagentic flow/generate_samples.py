"""
Generate sample datasets for demonstrating the multi-agent data platform.
Creates CSV and Excel files in sample_data/ directory.
"""

import os
import pandas as pd
import numpy as np
from datetime import datetime, timedelta

SAMPLE_DIR = os.path.join(os.path.dirname(__file__), "sample_data")


def generate_all_samples():
    """Generate all sample datasets."""
    os.makedirs(SAMPLE_DIR, exist_ok=True)
    generate_sales_data()
    generate_customer_data()
    generate_inventory_data()
    print("[SampleData] All sample datasets generated in sample_data/")


def generate_sales_data():
    """Generate a sales transactions dataset (CSV)."""
    np.random.seed(42)
    n = 500
    products = ["Laptop", "Phone", "Tablet", "Headphones", "Monitor", "Keyboard", "Mouse", "Charger"]
    regions = ["North", "South", "East", "West", "Central"]
    channels = ["Online", "Retail", "Wholesale"]

    start_date = datetime(2024, 1, 1)
    dates = [start_date + timedelta(days=int(x)) for x in np.random.randint(0, 365, n)]

    data = {
        "transaction_id": [f"TXN-{i+1:05d}" for i in range(n)],
        "date": dates,
        "product": np.random.choice(products, n),
        "region": np.random.choice(regions, n),
        "channel": np.random.choice(channels, n),
        "quantity": np.random.randint(1, 50, n),
        "unit_price": np.round(np.random.uniform(15.0, 1200.0, n), 2),
        "discount_pct": np.round(np.random.choice([0, 0, 0, 5, 10, 15, 20], n).astype(float), 1),
        "customer_id": [f"CUST-{x:04d}" for x in np.random.randint(1, 200, n)],
    }
    data["total_amount"] = np.round(
        data["quantity"] * data["unit_price"] * (1 - data["discount_pct"] / 100), 2
    )

    # Inject some data quality issues for profiling to find
    df = pd.DataFrame(data)
    # Nulls
    null_idx = np.random.choice(n, 15, replace=False)
    df.loc[null_idx[:5], "region"] = None
    df.loc[null_idx[5:10], "customer_id"] = None
    df.loc[null_idx[10:], "discount_pct"] = None
    # Duplicates (copy 5 rows)
    dup_rows = df.sample(5, random_state=7)
    df = pd.concat([df, dup_rows], ignore_index=True)
    # Outlier
    df.loc[0, "unit_price"] = 99999.99
    df.loc[0, "total_amount"] = 99999.99 * df.loc[0, "quantity"]

    df.to_csv(os.path.join(SAMPLE_DIR, "sales_data.csv"), index=False)
    return df


def generate_customer_data():
    """Generate a customer master dataset (Excel) - for mapping/reconciliation with sales."""
    np.random.seed(123)
    n = 220  # More customers than in sales to have unmatched records
    cities = ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix",
              "Philadelphia", "San Antonio", "San Diego", "Dallas", "Austin"]
    tiers = ["Gold", "Silver", "Bronze", "Platinum"]
    
    data = {
        "cust_id": [f"CUST-{i+1:04d}" for i in range(n)],
        "customer_name": [f"Customer {i+1}" for i in range(n)],
        "email": [f"customer{i+1}@example.com" for i in range(n)],
        "city": np.random.choice(cities, n),
        "tier": np.random.choice(tiers, n, p=[0.15, 0.35, 0.40, 0.10]),
        "signup_date": [
            (datetime(2020, 1, 1) + timedelta(days=int(x))).strftime("%Y-%m-%d")
            for x in np.random.randint(0, 1500, n)
        ],
        "lifetime_value": np.round(np.random.uniform(100, 50000, n), 2),
        "is_active": np.random.choice([True, False], n, p=[0.85, 0.15]),
    }

    df = pd.DataFrame(data)
    # Inject nulls
    null_idx = np.random.choice(n, 10, replace=False)
    df.loc[null_idx[:5], "email"] = None
    df.loc[null_idx[5:], "city"] = None

    df.to_excel(os.path.join(SAMPLE_DIR, "customer_data.xlsx"), index=False)
    return df


def generate_inventory_data():
    """Generate an inventory/warehouse dataset (CSV) - for reconciliation with sales."""
    np.random.seed(99)
    products = ["Laptop", "Phone", "Tablet", "Headphones", "Monitor", "Keyboard", "Mouse", "Charger"]
    warehouses = ["WH-North", "WH-South", "WH-East", "WH-West", "WH-Central"]

    rows = []
    for product in products:
        for wh in warehouses:
            rows.append({
                "product_name": product,
                "warehouse": wh,
                "stock_quantity": np.random.randint(10, 500),
                "reorder_level": np.random.randint(5, 50),
                "last_restock_date": (datetime(2024, 6, 1) + timedelta(days=int(np.random.randint(0, 180)))).strftime("%Y-%m-%d"),
                "unit_cost": round(np.random.uniform(10.0, 900.0), 2),
            })

    df = pd.DataFrame(rows)
    df.to_csv(os.path.join(SAMPLE_DIR, "inventory_data.csv"), index=False)
    return df


if __name__ == "__main__":
    generate_all_samples()

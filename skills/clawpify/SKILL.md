---
name: clawpify
description: Interact with Shopify stores via GraphQL Admin API. List/search/create/update products, manage orders, customers, inventory, discounts, and fulfillment. Use when users ask about Shopify store operations, product management, order handling, or inventory queries.
---

# Clawpify — Shopify GraphQL Admin API

A comprehensive skill for interacting with Shopify's GraphQL Admin API. Enables querying and managing all aspects of Shopify store data.

## When to Use This Skill

Use this skill when the user asks about:

- Products (list, search, create, update, delete)
- Orders (view, cancel, fulfill)
- Customers (list, create, update)
- Inventory (check levels, adjust quantities)
- Discounts (create codes, manage promotions)
- Any other Shopify store operations

## Critical Operations Requiring Permission

**IMPORTANT:** Before executing any of the following operations, you MUST ask for explicit user permission:

- **Refunds**: Create refunds (permanent financial transactions)
- **Order Cancellations**: Cancel orders (may trigger refunds)
- **Gift Card Deactivation**: Permanently disable gift cards
- **Inventory Adjustments**: Modify stock levels
- **Product Deletions**: Permanently remove products
- **Discount Activations**: Change pricing for customers

Always show what will be changed and wait for user confirmation.

## How to Use

- Use the `shopify_graphql` tool to execute queries (requires `SHOPIFY_STORE` and `SHOPIFY_ACCESS_TOKEN` set)
- Check for errors (GraphQL issues) and userErrors (validation issues)
- Use pagination with first/after for large result sets
- Format all IDs as: `gid://shopify/Resource/123`

## Available References

For detailed patterns and examples, see:

- [products.md](references/products.md) — Products and variants management
- [orders.md](references/orders.md) — Order operations
- [customers.md](references/customers.md) — Customer management
- [inventory.md](references/inventory.md) — Inventory and locations
- [discounts.md](references/discounts.md) — Discount codes and promotions
- [fulfillments.md](references/fulfillments.md) — Order fulfillment and shipping

## Quick Examples

### List Recent Orders
```graphql
query {
  orders(first: 10, sortKey: CREATED_AT, reverse: true) {
    nodes { id, name, totalPriceSet { shopMoney { amount currencyCode } }, customer { displayName } }
  }
}
```

### Search Products
```graphql
query {
  products(first: 10, query: "title:*shirt* AND status:ACTIVE") {
    nodes { id, title, status }
  }
}
```

### Check Inventory
```graphql
query GetInventory($id: ID!) {
  inventoryItem(id: $id) {
    inventoryLevels(first: 5) {
      nodes { quantities(names: ["available"]) { name, quantity }, location { name } }
    }
  }
}
```

## Error Handling

Always check responses:
- `errors` array = GraphQL syntax issues
- `userErrors` in mutations = validation problems

## Best Practices

- Request only needed fields to optimize response size
- Use pagination for lists that may grow
- Check userErrors in all mutation responses
- Ask permission before dangerous operations
- Use bulk operations for large data exports/imports
- Handle rate limits with exponential backoff

## Prerequisites

- `SHOPIFY_STORE` and `SHOPIFY_ACCESS_TOKEN` environment variables set
- Shopify Admin API access (private app or custom app with Admin API scopes)

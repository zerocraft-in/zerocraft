# Database Architecture

## Platform DB (Tokyo — yabctjohmktiwgqtuwlw)

Owned by Zerocraft. Contains all business data.

### Tables
| Table | Description |
|-------|-------------|
| profiles | User accounts (extends auth.users) |
| clients | Client management |
| blog_posts | CMS — blog content |
| support_tickets | Customer support |
| project_templates | Sellable project templates |
| invoices | Client invoices |

### RLS Policy
- Public: read published blog posts, templates
- Authenticated (team): full CRUD on all tables
- Owner role: manage team + billing

## Commerce DB (Seoul — lzoardvthlymgzhoyqmv)

Store operations only.

### Tables
| Table | Description |
|-------|-------------|
| products | Merchandise catalog |
| orders | Customer orders |
| order_items | Order line items |
| store_customers | Store customer profiles |

### RLS Policy
- Public: read active products
- Customers: read own orders only
- Service role: full access (server-side only)

## Money Convention
All monetary values stored as INTEGER PAISE (100 paise = ₹1).
Never use FLOAT for money. Use utils/money.ts for formatting.

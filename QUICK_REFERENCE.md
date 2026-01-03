# ⚡ QUICK START GUIDE - Database Seeding

## 🎯 TL;DR

```bash
# Run seeding
cd server
npm run db:seed

# Verify data
node verifySeeding.js

# Start servers
npm run dev                    # Backend (port 5001)
cd ../client && npm run dev    # Frontend (port 3001)

# Login with
# Email: admin@d4mfg.com
# Password: admin123
```

---

## 📊 What Gets Seeded

✅ **76 Records** across **19 Modules**:
- 3 Users
- 6 Employees + 11 HR records
- 3 Suppliers + 4 Customers
- 7 Raw Materials + 4 Finished Goods
- 4 Stock Items across 2 Warehouses
- 4 Equipment + 4 Production Orders
- 2 BOMs + 4 BOM Items
- 2 QC Materials + 4 QC Tests
- 3 QA Tasks
- 2 RFQs + 2 Invoices
- 1 CAPA Record

---

## 🔑 Login Credentials

```
Admin:  admin@d4mfg.com / admin123
QC:     qc@d4mfg.com / user123
QA:     qa@d4mfg.com / user123
```

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `server/src/seedMaster.js` | Master seeder (76 records) |
| `server/verifySeeding.js` | Verify seeded data |
| `SEEDING_MASTER.md` | Full documentation |
| `package.json` | npm scripts (db:seed) |

---

## ⏱️ Performance

- **Execution**: 0.66 seconds
- **Records**: 76 created
- **Errors**: 0
- **Status**: ✅ Production Ready

---

## 🚫 Troubleshooting

**Port conflict?**
```bash
taskkill /F /IM node.exe
npm run dev
```

**Need fresh data?**
```bash
npm run db:reset
npm run db:seed
```

**Check data quality?**
```bash
node verifySeeding.js
```

---

## 📞 Need Help?

See `SEEDING_MASTER.md` for:
- Complete module breakdown
- Sample data examples
- Relationship diagrams
- Advanced troubleshooting

---

**Seeding System Status**: ✅ Ready to Use

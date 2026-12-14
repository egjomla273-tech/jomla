# Jomla — Smoke Test Checklist

*Run these tests after publication to verify the store is ready for customers.*

## 🔐 Admin Authentication

| # | Test | Expected |
|---|------|----------|
| 1 | Open `/admin` and enter valid credentials | Login successful, redirected to dashboard |
| 2 | Logout from the admin menu | Session cleared, redirected to login page |
| 3 | Try accessing `/admin/products` without login | Redirected to login page |

## 📦 Product Management

| # | Test | Expected |
|---|------|----------|
| 4 | Add a new product via `/admin/products/new` | Product created, appears in product list |
| 5 | Edit an existing product | Changes saved, reflected immediately |
| 6 | Delete a product | Product removed, order history preserved |
| 7 | Upload a product image to R2 | Image uploaded successfully, visible in product editor |
| 8 | Toggle product active/inactive status | Status updated, product shows/hides in storefront |

## 🏷️ Category Management

| # | Test | Expected |
|---|------|----------|
| 9 | Add a new category via `/admin/categories/new` | Category created, appears in category list |
| 10 | Edit an existing category | Changes saved |
| 11 | Delete a category containing products | Error: "لا يمكن حذف فئة تحتوي على منتجات" |
| 12 | Toggle category active/inactive | Status updated |

## 🚚 Shipping Zones Management

| # | Test | Expected |
|---|------|----------|
| 13 | Open `/admin/shipping` | List of shipping zones displayed |
| 14 | Add a new shipping zone | Zone created with governorates, fee, and threshold |
| 15 | Edit an existing shipping zone | Changes saved |
| 16 | Toggle zone active/inactive | Zone shows/hides in checkout |
| 17 | Delete a shipping zone | Confirmation dialog, zone removed if no orders reference it |
| 18 | Search/filter zones | Works correctly |

## 📞 Store Settings

| # | Test | Expected |
|---|------|----------|
| 19 | Set the store WhatsApp number | Number saved, visible in checkout |
| 20 | Verify the WhatsApp number appears in checkout | Correct number displayed |

## 🌐 Storefront (Customer Flow)

| # | Test | Expected |
|---|------|----------|
| 21 | Browse products on `/shop` | Products load correctly |
| 22 | Search for a product | Results filtered by name/SKU |
| 23 | Select a category | Products in category displayed |
| 24 | Add a product to cart | Item added, cart count updates |
| 25 | Proceed to checkout | Cart totals calculated correctly |
| 26 | Select a shipping governorate | Available zones shown, fee calculated |
| 27 | Apply a valid coupon | Discount applied, total reduced |
| 28 | Apply an expired coupon | Error: "انتهت صلاحية كود الخصم" |
| 29 | Apply a coupon at its usage limit | Error: "تم استهلاك عدد استخدامات كود الخصم" |
| 30 | Minimum order amount not met | Error: "الحد الأدنى لاستخدام الكود هو…" |
| 31 | Complete order creation | Order created with status `pending_whatsapp` |
| 32 | View order confirmation | Order number displayed, status `pending_whatsapp` |
| 33 | Open WhatsApp from order confirmation | WhatsApp opens with order summary |
| 34 | Admin confirms order from dashboard | Order status changes to `confirmed`, coupon usage consumed once |
| 35 | Check inventory decremented once after confirmation | Stock reduced by ordered quantity |

## ⚠️ Edge Cases

| # | Test | Expected |
|---|------|----------|
| 36 | Insufficient stock | Order fails with: "الكمية المطلوبة… غير متوفرة حالياً" |
| 37 | Out-of-stock product added to cart | Warning shown, checkout blocked or qty limited |
| 38 | Coupon already used (repeated checkout) | No double-consumption; limit enforced |
| 39 | Shipping zone deactivated during checkout | Error: "الشحن غير متاح لهذه المحافظة حالياً" |
| 40 | WhatsApp number not configured | Warning: "رقم واتساب المتجر غير مضبوط" |
| 41 | Rapid double-click on order button | No duplicate orders; idempotency handled |
| 42 | Open WhatsApp and fail to send | Order remains `pending_whatsapp`, can be retried |
| 43 | Old order with `pending` status | Visible in order list, can be confirmed or cancelled |

## 📊 Results Verification

- All admin operations should show success/failure messages (not silent failures)
- No "success messages" without verifiable action
- Historical order data preserved (shipping costs, coupon usage)
- R2 image uploads work without errors
- Arabic RTL layout correct on all pages
- Mobile-responsive design works on phone width

---

**If any test fails**, note the issue in the final report and prioritize fixing:
1. Critical: Checkout cannot complete, orders lost, data corruption
2. High: Admin features broken, checkout missing shipping options
3. Medium: UI inconsistencies, non-blocking warnings
4. Low: Aesthetic issues, minor UX improvements
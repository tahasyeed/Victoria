import nodemailer from "nodemailer";
export async function sendOrderEmail(order) {
  const required = [
    "SMTP_HOST",
    "SMTP_USER",
    "SMTP_PASS",
    "OWNER_NOTIFICATION_EMAIL",
  ];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length)
    throw new Error(`Email is not configured. Missing: ${missing.join(", ")}`);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const c = order.customer;
  const html = `<div style="font-family:Arial,sans-serif;color:#28243a;max-width:650px;margin:auto"><h2 style="color:#7441a6">New order — Victoria Creation</h2><p>A new order has been placed on your website.</p><h3>${escapeHtml(order.orderNumber)}</h3><p><b>Customer:</b> ${escapeHtml(c.name)}<br><b>Phone:</b> ${escapeHtml(c.phone)}<br><b>Email:</b> ${escapeHtml(c.email)}</p><p><b>Delivery address:</b><br>${escapeHtml(c.address).replace(/\n/g, "<br>")}</p><p><b>Item:</b> ${escapeHtml(order.productTitle)}<br><b>Price:</b> ₹${Number(order.quotedPrice || 0).toLocaleString("en-IN")}</p><p><b>Customization:</b><br>${escapeHtml(order.customization || "No additional customization").replace(/\n/g, "<br>")}</p>${order.referenceImage ? `<p><a href="${order.referenceImage}">View customer reference image</a></p>` : ""}<hr><p>Open your owner dashboard to manage this order.</p></div>`;
  return transporter.sendMail({
    from: `${process.env.MAIL_FROM_NAME || "Victoria Creation"} <${process.env.SMTP_USER}>`,
    to: process.env.OWNER_NOTIFICATION_EMAIL,
    replyTo: c.email,
    subject: `New order ${order.orderNumber} — ${c.name}`,
    html,
    text: `New order ${order.orderNumber}\nCustomer: ${c.name}\nPhone: ${c.phone}\nEmail: ${c.email}\nAddress: ${c.address}\nItem: ${order.productTitle}\nPrice: ₹${order.quotedPrice}\nCustomization: ${order.customization}\nReference image: ${order.referenceImage || "Not provided"}`,
  });
}
function escapeHtml(v = "") {
  return String(v).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
}

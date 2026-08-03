import { Injectable } from '@nestjs/common';

@Injectable()
export class MailService {
  async sendOrderConfirmation(to: string, orderNumber: string, total: string): Promise<void> {
    const message = {
      to,
      subject: `Potwierdzenie zamówienia ${orderNumber}`,
      text: `Dziękujemy za zamówienie ${orderNumber}. Łączna kwota: ${total}. O kolejnych etapach poinformujemy e-mailem.`,
      html: `<h1>Dziękujemy za zamówienie</h1><p>Numer zamówienia: <strong>${orderNumber}</strong></p><p>Łączna kwota: <strong>${total}</strong></p>`,
    };
    const endpoint = process.env.COMMERCE_MAIL_API_URL ?? process.env.MAIL_API_URL;
    const token = process.env.COMMERCE_MAIL_API_TOKEN ?? process.env.MAIL_API_TOKEN ?? process.env.BREVO_API_KEY;
    if (!endpoint || !token) {
      console.info('[mail:commerce-api]', JSON.stringify(message, null, 2));
      return;
    }
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(endpoint.includes('brevo.com') ? { 'api-key': token } : { authorization: `Bearer ${token}` }) },
      body: JSON.stringify(endpoint.includes('brevo.com') ? {
        sender: { name: 'Królicza Nora', email: process.env.MAIL_FROM_ADDRESS ?? 'sklep@krolicza-nora.com.pl' },
        to: [{ email: to }], subject: message.subject, textContent: message.text, htmlContent: message.html,
      } : message),
    });
    if (!response.ok) throw new Error(`Mail API responded with ${response.status}`);
  }
}

export function generateOtpEmailTemplate(otp: string): string {
  // simple HTML-escape to avoid accidental injection if otp comes from an untrusted source
  const escapeHtml = (str: string) =>
    str
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');

  const safeOtp = escapeHtml(otp);

  // sample CDN image (replace with your real CDN / S3 URL)
  const logoUrl =
    'https://web-expense6-public-assets.s3.us-east-1.amazonaws.com/logo.svg';

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Expense6 - Verification Code</title>
    <style>
      body {
        margin: 0;
        padding: 0;
        -webkit-text-size-adjust: 100%;
        -ms-text-size-adjust: 100%;
      }
      table {
        border-spacing: 0;
      }
      img {
        border: 0;
        display: block;
        line-height: 100%;
      }
      .otp {
        font-family: "Courier New", Courier, monospace;
        font-weight: 700;
        letter-spacing: 12px;
        font-size: 32px;
      }
      @media only screen and (max-width: 480px) {
        .container {
          width: 100% !important;
          padding: 16px !important;
        }
        .otp {
          font-size: 24px !important;
          letter-spacing: 8px !important;
        }
      }
    </style>
  </head>
  <body style="background: #f4f5f7; margin: 0; padding: 24px">
    <!-- Preheader -->
    <div
      style="
        display: none;
        max-height: 0;
        overflow: hidden;
        color: #fff;
        line-height: 1px;
        max-width: 0;
        opacity: 0;
      "
    >
      Your verification code for Expense6 — expires in 10 minutes.
    </div>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center">
          <!-- Main container -->
          <table
            role="presentation"
            cellpadding="0"
            cellspacing="0"
            width="600"
            class="container"
            style="
              width: 100%;
              max-width: 600px;
              background: #ffffff;
              border-radius: 10px;
              border: 1px solid #e0e0e0;
              padding: 28px;
              gap: 20px;
            "
          >
            <!-- Logo -->
            <tr>
              <td align="center" style="padding-bottom: 18px">
                <img
                  src="https://web-expense6-public-assets.s3.us-east-1.amazonaws.com/logo.svg"
                  alt="Expense6 logo"
                  width="170"
                  height="43"
                  style="display: block; max-width: 100%; height: auto"
                />
              </td>
            </tr>

            <!-- Title + Text -->
            <tr>
              <td style="padding: 8px 24px 0 24px; text-align: center">
                <h2
                  style="
                    margin: 0 0 8px 0;
                    font-family: Arial, Helvetica, sans-serif;
                    font-size: 20px;
                    color: #111111;
                  "
                >
                  Verification code (OTP)
                </h2>
                <p
                  style="
                    margin: 0;
                    font-family: Arial, Helvetica, sans-serif;
                    font-size: 14px;
                    color: #666666;
                    line-height: 1.5;
                  "
                >
                  Welcome to Expense6! confirm your email and complete your
                  <br />
                  account setup with the verification code below.
                </p>
              </td>
            </tr>

            <!-- OTP -->
            <tr>
              <td align="center" style="padding: 28px 24px 10px 24px">
                <div
                  style="
                    display: inline-block;
                    background: #f7f7f7;
                    border-radius: 8px;
                    padding: 18px 22px;
                  "
                >
                  <span class="otp" style="display: block; color: #111111"
                    >${otp}</span
                  >
                </div>
              </td>
            </tr>

            <!-- Support -->
            <tr>
              <td style="padding: 24px 24px 6px 24px; text-align: center">
                <hr
                  style="
                    border: none;
                    border-top: 1px solid #e6e6e6;
                    margin: 20px 0;
                  "
                />
                <p
                  style="
                    margin: 0;
                    font-family: Arial, Helvetica, sans-serif;
                    font-size: 13px;
                    color: #555555;
                    line-height: 1.4;
                  "
                >
                  If you have any questions while you’re getting <br />
                  started, visit
                  <a
                    href="https://expense6.com/terms/"
                    style="color: #1a73e8; text-decoration: none"
                    >www.expense6.com</a
                  >
                  for support.
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding: 18px 24px 8px 24px; text-align: center">
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  style="
                    width: 100%;
                    font-family: Arial, Helvetica, sans-serif;
                    font-size: 12px;
                    color: #777777;
                  "
                >
                  <tr>
                    <td align="center" style="padding: 6px 0">
                      <a
                        href="https://expense6.com/terms/"
                        style="
                          color: #777777;
                          text-decoration: none;
                          margin: 0 8px;
                        "
                        >Terms &amp; Conditions</a
                      >
                      |
                      <span style="margin: 0 8px">© 2025 IDIA Corporation</span>
                      |
                      <a
                        href="https://expense6.com/privacy/"
                        style="
                          color: #777777;
                          text-decoration: none;
                          margin: 0 8px;
                        "
                        >Privacy Policy</a
                      >
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          <!-- end main container -->
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

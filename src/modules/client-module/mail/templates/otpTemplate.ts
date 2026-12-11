interface OtpTemplateParams {
  fullName: string;
  otp: string;
  heading: string;
  message: string;
  expiresInMinutes?: number;
}

export const otpTemplate = ({ fullName, otp, heading, message, expiresInMinutes = 5 }: OtpTemplateParams) => `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${heading} - RentLink</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
    </style>
  </head>
  <body style="margin:0; padding:0; background-color:#F8FAFC; font-family:'Inter', sans-serif;">
    <center style="width:100%; padding:60px 0;">
      <table cellpadding="0" cellspacing="0" border="0" align="center" role="presentation"
        style="max-width:480px; width:100%; background:#ffffff; border-radius:10px; padding:2rem; box-shadow:0px 2px 6px rgba(0,0,0,0.1);">

        <tr>
          <td align="center" style="padding-bottom:20px;">
            <img
              src="https://res.cloudinary.com/dn5w66cpx/image/upload/v1762076041/rentlink_olyp1v.jpg"
              alt="Logo"
              width="150"
              style="display: block;"
            />
          </td>
        </tr>

        <tr>
          <td style="border-top:1px solid #E2E8F0; padding-top:1.5rem;">
            <h2 style="font-size:18px; color:#1E293B; margin:0 0 8px 0;">Hi ${fullName},</h2>
            <p style="font-size:14px; color:#475569; line-height:22px; margin:0 0 16px 0;">
              ${message}
            </p>
          </td>
        </tr>

        <tr>
          <td align="center" style="padding:20px 0;">
            <div style="background-color:#F1F5F9; border-radius:8px; padding:16px 32px; display:inline-block;">
              <span style="font-size:32px; font-weight:700; letter-spacing:8px; color:#1E293B;">${otp}</span>
            </div>
          </td>
        </tr>

        <tr>
          <td style="font-size:13px; color:#64748B; text-align:center; padding-top:10px;">
            This code expires in <strong>${expiresInMinutes} minutes</strong>. If you didn't request this, you can safely ignore this email.
          </td>
        </tr>

        <tr>
          <td style="padding-top:30px; border-top:1px solid #E2E8F0;">
            <p style="font-size:12px; color:#94A3B8; text-align:center; margin:0;">
              © ${new Date().getFullYear()} RentLink. All rights reserved.
            </p>
          </td>
        </tr>

      </table>
    </center>
  </body>
</html>
`;

"""
Shared HTML email template for MakeItHappen. All transactional emails use this wrapper.
"""
import html as html_module
from django.conf import settings

# Standard greeting and closing for all emails
def get_email_display_name(user):
    """Return full name for email greeting, or username, or 'there'."""
    if user is None:
        return 'there'
    full = (user.get_full_name() or '').strip()
    if full:
        return full
    return user.username or 'there'


EMAIL_CLOSING = "Best regards,\nMakeItHappen UVT Team"

# Logo URL for emails (absolute). Override with EMAIL_LOGO_URL in settings if needed.
def _logo_url():
    return getattr(settings, 'EMAIL_LOGO_URL', 'https://makeithappen.e-uvt.ro/logo.png')

# Wrapper: content goes in the middle, footer in the bottom bar, logo at the very bottom.
EMAIL_HTML_TEMPLATE = '''
<div style="background:#f6f7fb;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#111">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #eee">
    <div style="padding:18px 18px 14px;background:linear-gradient(180deg,rgba(13,110,253,.10),rgba(13,110,253,0));border-bottom:1px solid #eee">
      <div style="font-weight:700;font-size:16px;line-height:1.2;margin:0;color:#0b2e63">MakeItHappen</div>
      <div style="font-size:12px;color:#5b6777;margin-top:4px">West University of Timișoara</div>
    </div>
    <div style="padding:18px">
      {content}
      <hr style="border:none;border-top:1px solid #eee;margin:16px 0">
      <p style="font-size:12px;color:#666;margin:0">If you have issues, please reply to this e-mail or use "Report a problem" in the application.</p>
    </div>
    <div style="padding:14px 18px;border-top:1px solid #eee;background:#fafafa">
      <div style="font-size:12px;color:#667085">{footer}</div>
    </div>
  </div>
  <div style="max-width:560px;margin:16px auto 0;text-align:center;font-size:11px;color:#98a2b3">© 2026 MakeItHappen UVT</div>
  <div style="max-width:560px;margin:12px auto 0;text-align:center">
    <img src="{logo_url}" alt="MakeItHappen" width="120" height="auto" style="display:inline-block;max-height:48px;width:auto;height:48px;object-fit:contain" />
  </div>
</div>
'''


def _plain_text_to_html(text):
    """Convert plain text to safe HTML (paragraphs and line breaks)."""
    if not text:
        return ''
    escaped = html_module.escape(text)
    # Paragraphs: double newline -> </p><p>
    parts = escaped.replace('\r\n', '\n').replace('\r', '\n').split('\n\n')
    paragraphs = ['<p style="margin:0 0 12px 0">' + p.strip().replace('\n', '<br/>') + '</p>' for p in parts if p.strip()]
    return ''.join(paragraphs) if paragraphs else '<p style="margin:0">' + escaped.replace('\n', '<br/>') + '</p>'


def make_email_html(body_content, footer_text=None, is_html=False):
    """
    Build full HTML email body using the MakeItHappen template.

    - body_content: main message. If is_html is False (default), treated as plain text and converted to HTML.
    - footer_text: optional footer line (e.g. "Password reset code"). Defaults to generic app name.
    - is_html: if True, body_content is inserted as-is (must be safe HTML).
    Returns the full HTML string.
    """
    content = body_content if is_html else _plain_text_to_html(body_content)
    footer = footer_text if footer_text else 'MakeItHappen UVT'
    return EMAIL_HTML_TEMPLATE.format(
        content=content,
        footer=html_module.escape(footer),
        logo_url=_logo_url(),
    )

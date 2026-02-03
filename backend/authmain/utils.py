"""
Helpers for auth. SSO = cont fără parolă: verificare în DB prin câmpul password gol.
"""


def get_client_ip(request):
    """
    IP-ul clientului: din X-Forwarded-For (când e în spatele nginx/proxy) sau REMOTE_ADDR.
    X-Forwarded-For poate fi "client, proxy1, proxy2" – se ia primul (clientul real).
    """
    if request is None:
        return None
    xff = request.META.get("HTTP_X_FORWARDED_FOR")
    if xff:
        return xff.split(",")[0].strip() or None
    return request.META.get("REMOTE_ADDR") or None


def user_has_password(user):
    """
    True dacă utilizatorul are parolă setată în DB (câmpul password nu e gol).
    Conturile SSO (e-UVT, Google, Microsoft) au password = '' în DB.
    """
    if user is None:
        return False
    p = getattr(user, "password", None)
    return bool((p or "").strip())

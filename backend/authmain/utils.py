"""
Helpers for auth. SSO = cont fără parolă: verificare în DB prin câmpul password gol.
"""


def user_has_password(user):
    """
    True dacă utilizatorul are parolă setată în DB (câmpul password nu e gol).
    Conturile SSO (e-UVT, Google, Microsoft) au password = '' în DB.
    """
    if user is None:
        return False
    p = getattr(user, "password", None)
    return bool((p or "").strip())

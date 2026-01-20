# Cum să vezi erorile Django

## Opțiunea 1: Loguri Docker (recomandat)
```bash
docker logs django_app
# sau pentru ultimele 100 de linii:
docker logs --tail 100 django_app
# sau pentru a urmări în timp real:
docker logs -f django_app
```

## Opțiunea 2: Activează DEBUG temporar
În `backend/backend/settings.py`, schimbă:
```python
DEBUG = True  # în loc de False
```

Apoi restart serverul și vei vedea eroarea completă în browser.

## Opțiunea 3: Verifică consola unde rulează serverul
Dacă rulezi `python manage.py runserver` direct, eroarea va apărea în consolă.

## Opțiunea 4: Verifică migrațiile
Eroarea poate fi din cauza că baza de date nu are câmpurile noi. Rulează:
```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

## Ce am corectat:
- Am eliminat câmpul `institution` din model
- Acum folosim `university` pentru a stoca Institution/Company
- Am actualizat toate serializers și views
- Am actualizat frontend-ul să folosească `university` în loc de `institution`

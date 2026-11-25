def calculate_1rm(weight: float, reps: int) -> float:
    """Laskee arvioidun 1RM-maksimin Epleyn kaavalla."""
    if reps <= 0 or weight < 0:
        raise ValueError("Painon ja toistojen on oltava nollaa suurempia.")
    if reps == 1:
        return round(float(weight), 2)
    
    # Epleyn kaava: 1RM = w * (1 + r / 30)
    one_rm = weight * (1 + (reps / 30))
    return round(one_rm, 2)


def get_recommended_workload(one_rm: float) -> dict:
    """Laskee suositellun sarjakuorman (60-80 % 1RM:stä)."""
    min_load = round(one_rm * 0.60, 2)
    max_load = round(one_rm * 0.80, 2)
    return {
        "min_load": min_load,
        "max_load": max_load,
        "percentage_range": "60-80%"
    }


def evaluate_progress(current_1rm: float, previous_1rm: float | None) -> dict:
    """Vertaa nykyistä maksimia edelliseen ja antaa kehityspalautteen."""
    if previous_1rm is None or previous_1rm <= 0:
        return {
            "status": "baseline_set",
            "message": "Ensimmäinen suoritus kirjattu! Tämä toimii pohjatasona jatkoseurannalle."
        }

    diff = round(current_1rm - previous_1rm, 2)
    if diff > 0:
        return {
            "status": "improved",
            "diff": diff,
            "message": f"Hienoa kehitystä! Arvioitu maksimisi on noussut {diff} kg. Voit lisätä sarjapainoja!"
        }
    elif diff < 0:
        return {
            "status": "decreased",
            "diff": diff,
            "message": f"Tulos jäi {abs(diff)} kg aiemmasta. Huolehdi riittävästä palautumisesta ja ravinnosta."
        }
    else:
        return {
            "status": "unchanged",
            "diff": 0.0,
            "message": "Tulos pysyi samana. Jatka nousujohteista harjoittelua!"
        }
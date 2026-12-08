## MODIFIED Requirements

### Requirement: Parallele Browser-Tests
Die Browser-Suite SHALL in der CI in mehreren parallelen Teilen laufen, in einer Browser-Umgebung, deren Version mit der installierten Testbibliothek übereinstimmt und die keine Pakete aus dem Netz nachinstallieren muss. Der Pflicht-Check „Prüfen und bauen“ MUST nur dann grün sein, wenn die statischen Prüfungen und jeder Teil der Browser-Suite erfolgreich waren; ein übersprungener oder abgebrochener Teil MUST als Fehler zählen.

#### Scenario: Ein Teil schlägt fehl
- **WHEN** ein Teil der Browser-Suite fehlschlägt und alle anderen Prüfungen grün sind
- **THEN** ist „Prüfen und bauen“ rot und der PR wird nicht gemergt

#### Scenario: Alles grün
- **WHEN** die statischen Prüfungen und alle Teile der Browser-Suite grün sind
- **THEN** ist „Prüfen und bauen“ grün

#### Scenario: Neue Version der Testbibliothek
- **WHEN** `@playwright/test` im Lockfile auf eine neue Version gehoben wird
- **THEN** laufen die Browser-Tests ohne weitere Änderung in der Browser-Umgebung derselben Version

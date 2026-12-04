# Stand: Morse-Trainer (2026-12-04)

## Was funktioniert
- Senden (Tab Lernen), Hören (Tab Hören) mit Farnsworth-Timing und Koch-Methode, Taste mit Live-Dekodierung, Text-zu-Morse, Optionen (DE/EN/VI). Siehe README.
- Neu: **Statistik** (Optionen, Bereich "Auswertung und Abkürzungen"): Fehlerquote je Zeichen (Senden/Hören getrennt), häufige Verwechslungen (neue Felder `confused` in `CharStats`, alte gespeicherte Stände bleiben lesbar), Stand der Abkürzungen. Logik in `src/lib/koch.ts` (`charReports`, `topConfusions`, `totals`), Screen `src/app/(tabs)/stats.tsx`.
- Neu: **Q-Codes und Abkürzungen** (40 Einträge in DE/EN/VI): Wort hören, Bedeutung wählen, mit Spaced Repetition (Leitner, `src/lib/srs.ts`, Daten `src/lib/abbrev.ts`, Screen `src/app/(tabs)/abbrev.tsx`). Nachsichtig: Fehler wirft nur einen Kasten zurück, kein Zeitdruck, Tempo aus den bestehenden Hör-Einstellungen (Standard 20/10 WPM Farnsworth, nicht verändert). Lernstand in AsyncStorage (`morse.srs.v1`), in den Optionen zurücksetzbar.
- Audio läuft über den bestehenden Weg (`playText`, dauerlaufender Oszillator); keine neuen Module, keine Emoji-Icons (Ionicons-Linien).
- `npm run check` (typecheck, lint, Jest) ist grün: 92 Tests, davon neu `srs`, `abbrev`, `abbrevKey`, Statistik-Funktionen in `koch`.

## Nächste Schritte
- Gerätetest der beiden neuen Screens (siehe offene Fragen).
- ERLEDIGT (2026-12-04): Prosigns `<AR>`, `<SK>`, `<BK>`, `<KN>`, `<BT>` (Code `PROSIGN_TABLE`/`codeOf` in `src/lib/morse.ts`; der Tokenizer erkennt `<AR>` als ein Zeichen, `buildSegments` sendet es ohne Zeichenpause) sind in der Abkürzungen-Übung (Art "Betriebszeichen", Anzeige als `<AR>`). Wiedergabe auf dem Gerät noch nicht gehört.
- ERLEDIGT (2026-12-04): Spaced Repetition für einzelne Koch-Zeichen. Jedes geübte Zeichen hat einen Leitner-Kasten (`src/lib/srs.ts` wiederverwendet, Fehler = nur ein Kasten zurück). `pickNextChar(progress, previous, random, charSrs, now)` nimmt in ca. 30 % der Züge (`DUE_SHARE`) ein fälliges Zeichen (niedrigster Kasten zuerst), sonst die bisherige Gewichtung; ohne fällige Zeichen unverändert. Speicher `morse.charsrs.v1` (Store: `charSrs`/`setCharSrs`, Senden und Hören gemeinsam), in den Optionen eigener Zurücksetzen-Knopf, Statistik zeigt "Zeichen fällig: x von y". Koch-Fortschritt, Tempo und Freischalt-Regeln unverändert. Nur Typecheck/Lint/Jest, nicht auf dem Gerät.
- ERLEDIGT (2026-12-04): Rückwärts-Richtung bei Abkürzungen. Umschalter oben im Screen "Hören und Bedeutung wählen" / "Bedeutung sehen und tasten". Prüflogik rein in `src/lib/abbrevKey.ts` (`expectedCodes`, `judgeKeyed`, Tests in `__tests__/abbrevKey.test.ts`); Tast-Erkennung über `useKeyer`/`MorseDecoder` und `MorseKey` wiederverwendet, Timing-nachsichtig (zählt nur die Punkt/Strich-Folge je Zeichen). Prosigns zählen als ein Zeichen (am Stück tasten). Gleicher Leitner-Lernstand wie die Hör-Richtung. Falsch: Code wird gezeigt und vorgespielt, Weiter ohne Zeitdruck.

## Offene Fragen an Philipp
- **Gerätetest offen (auch Tast-Richtung der Abkürzungen: Taste/Pausen, Prosigns am Stück):** Nicht auf Gerät oder Simulator geprüft (bewusst kein Build/`expo start`). Nur Typecheck, Lint und Jest. Wirkt Navigation Optionen -> Statistik/Abkürzungen -> Zurück sauber? Passen Tempo und Auswahltexte?
- Sollen Statistik und Abkürzungen eigene Tabs bekommen statt Einstieg über die Optionen? (Fünf Tabs sind schon belegt.)
- Technischer Hinweis: Die Route-Typen von Expo Router werden erst bei `expo start` neu erzeugt, deshalb steht bei `router.navigate('/stats' as never)` ein Cast.

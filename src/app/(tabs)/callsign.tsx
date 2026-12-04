/**
 * Rufzeichen hören: Ein zufälliges, realistisch aufgebautes Amateurfunk-Rufzeichen
 * wird mit den Hör-Einstellungen vorgespielt, man tippt es ein. Bewertung zeichenweise,
 * ohne Zeitdruck, beliebig oft wiederholbar.
 */

import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hapticResult } from '../../audio/haptics';
import { playText, stopPlayback } from '../../audio/playback';
import { Button } from '../../components/ui';
import { useT } from '../../i18n';
import { CallsignJudgement, generateCallsign, judgeCallsign } from '../../lib/callsign';
import { unlockedChars } from '../../lib/koch';
import { farnsworthSpacing } from '../../lib/timing';
import { useStore } from '../../state/store';
import { Palette, radius, useTheme } from '../../theme';

type Level = 'all' | 'koch';

export default function CallsignScreen() {
  const { colors, styles } = useTheme(makeStyles);
  const t = useT();
  const { settings, progress } = useStore();
  const [level, setLevel] = useState<Level>('all');
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<CallsignJudgement | null>(null);

  const make = useCallback(
    (lv: Level) =>
      generateCallsign(Math.random, lv === 'koch' ? { allowed: unlockedChars(progress.listen) } : {}),
    [progress.listen],
  );
  const [target, setTarget] = useState(() => make('all'));

  useEffect(() => () => stopPlayback(), []);

  const play = useCallback(
    (call: string) => {
      stopPlayback();
      setPlaying(true);
      playText(call, {
        spacing: farnsworthSpacing(settings.charWpm, settings.effectiveWpm),
        frequency: settings.frequency,
        volume: settings.volume,
        sound: true,
        vibrate: false,
        onDone: () => setPlaying(false),
      });
    },
    [settings],
  );

  const next = (lv: Level = level) => {
    const c = make(lv);
    setTarget(c);
    setTyped('');
    setResult(null);
    play(c);
  };

  const check = () => {
    if (result || !started) return;
    const r = judgeCallsign(target, typed);
    setResult(r);
    if (settings.haptics) hapticResult(r.correct);
    if (!r.correct) play(target);
  };

  const changeLevel = (lv: Level) => {
    if (lv === level) return;
    setLevel(lv);
    stopPlayback();
    setPlaying(false);
    setTarget(make(lv));
    setTyped('');
    setResult(null);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Button icon="chevron-back" label={t('common.back')} variant="ghost" onPress={() => router.navigate('/settings')} />
          <Text style={styles.title}>{t('callsign.title')}</Text>
        </View>
        <Text style={styles.muted}>
          {t('callsign.info', { char: settings.charWpm, eff: settings.effectiveWpm })}
        </Text>

        <View style={styles.modes}>
          {(['all', 'koch'] as const).map((lv) => (
            <Pressable
              key={lv}
              accessibilityRole="button"
              accessibilityState={{ selected: level === lv }}
              onPress={() => changeLevel(lv)}
              style={[styles.mode, level === lv && { borderColor: colors.accent, backgroundColor: colors.accentDim }]}
            >
              <Text style={styles.modeText}>{t(lv === 'all' ? 'callsign.levelAll' : 'callsign.levelKoch')}</Text>
            </Pressable>
          ))}
        </View>
        {level === 'koch' && <Text style={styles.muted}>{t('callsign.kochNote')}</Text>}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(started ? 'callsign.again' : 'callsign.startLabel')}
          onPress={() => {
            if (!started) setStarted(true);
            play(target);
          }}
          style={({ pressed }) => [
            styles.playBox,
            playing && styles.playing,
            result && { borderColor: result.correct ? colors.good : colors.bad },
            pressed && { opacity: 0.8 },
          ]}
        >
          {result ? (
            <>
              <View style={styles.charRow}>
                {result.chars.map((c, i) => (
                  <View key={i} style={styles.charCell}>
                    <Text style={[styles.bigChar, { color: c.state === 'ok' ? colors.good : colors.bad }]}>
                      {c.expected}
                    </Text>
                    <Text style={[styles.typedChar, { color: c.state === 'ok' ? colors.muted : colors.bad }]}>
                      {c.state === 'ok' ? ' ' : c.state === 'missing' ? t('callsign.missing') : c.typed}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={styles.muted}>
                {result.correct ? t('callsign.correct') : t('callsign.wrong', { n: result.wrong })}
              </Text>
              {result.extra !== '' && <Text style={styles.muted}>{t('callsign.extra', { text: result.extra })}</Text>}
              {!result.correct && <Text style={styles.muted}>{t('callsign.expected', { call: target })}</Text>}
            </>
          ) : (
            <>
              <Text style={styles.playIcon}>{started ? (playing ? '♪' : '↻') : '▶'}</Text>
              <Text style={styles.muted}>{t(started ? 'callsign.again' : 'callsign.start')}</Text>
            </>
          )}
        </Pressable>

        {started && !result && (
          <>
            <TextInput
              value={typed}
              onChangeText={setTyped}
              placeholder={t('callsign.placeholder')}
              placeholderTextColor={colors.faint}
              autoCapitalize="characters"
              autoCorrect={false}
              style={styles.input}
              accessibilityLabel={t('callsign.inputLabel')}
              onSubmitEditing={check}
              returnKeyType="done"
            />
            <View style={styles.row}>
              <Button icon="volume-high" label={t('callsign.hear')} onPress={() => play(target)} />
              <Button label={t('callsign.check')} icon="checkmark" variant="primary" onPress={check} />
            </View>
          </>
        )}
        {result && (
          <View style={styles.row}>
            <Button icon="volume-high" label={t('callsign.hear')} onPress={() => play(target)} />
            <Button label={t('callsign.next')} icon="arrow-forward" variant="primary" onPress={() => next()} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    page: { padding: 16, gap: 14, width: '100%', maxWidth: 720, alignSelf: 'center' },
    head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { color: colors.text, fontSize: 20, fontWeight: '700' },
    muted: { color: colors.muted, fontSize: 13, textAlign: 'center' },
    row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    modes: { flexDirection: 'row', gap: 8 },
    mode: {
      flex: 1,
      padding: 12,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surfaceHigh,
      alignItems: 'center',
    },
    modeText: { color: colors.text, fontSize: 15 },
    playBox: {
      minHeight: 170,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      padding: 12,
    },
    playing: { borderColor: colors.accent, backgroundColor: colors.accentDim },
    playIcon: { color: colors.accent, fontSize: 56, lineHeight: 64 },
    charRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
    charCell: { alignItems: 'center', minWidth: 30 },
    bigChar: { fontSize: 36, fontWeight: '800', lineHeight: 42 },
    typedChar: { fontSize: 14, fontWeight: '600', minHeight: 18 },
    input: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '700',
      letterSpacing: 2,
      backgroundColor: colors.surfaceHigh,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
  });

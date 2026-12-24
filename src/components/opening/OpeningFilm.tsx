import { useEventListener } from 'expo';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { ArrowRight, FastForward, Play, Volume2, VolumeX, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { PopIn } from '@/components/ui/PopIn';
import { haptic } from '@/lib/feedback';
import { useSettings } from '@/store/settings';
import { FILM, FILM_HITS, FILM_TITLE_DONE, lineAt } from '@/story/opening';
import { fonts, maxContentWidth, palette, radius, spacing } from '@/theme/tokens';
import type { OpeningProps } from './OpeningPages';

const SOURCE: number = require('../../../assets/video/opening.mp4');

/** The film is 9 wide and 16 high. It may lose this much at the edges to fill other screens; the rest stays black. */
const SHAPE = 9 / 16;
const MAX_ZOOM = 1.2;

/** Without a film after this long, the story goes on as pages. */
const PATIENCE = 10_000;

const SPEAKER = {
  muddle: { name: 'The Brain Fog', color: '#4B3F8F' },
  mo: { name: 'Mo', color: palette.coral.deep },
};

/** Browsers only play sound after the first tap on the page. Phones always may. */
const mayStart = () =>
  Platform.OS !== 'web' || (typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive === true);

const setMuted = (player: VideoPlayer, muted: boolean) => {
  player.muted = muted;
};

/** How it all began, as a short film with its own music. It waits when you leave the app, and you can always skip it. */
export function OpeningFilm({ again, onLeave, onFail }: OpeningProps & { onFail: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const soundOn = useSettings((s) => s.soundOn);
  const updateSettings = useSettings((s) => s.update);
  const [started, setStarted] = useState(mayStart);
  const [held, setHeld] = useState(!started);
  const [away, setAway] = useState(false);
  /** The film really moves. A browser can also refuse to play, or be very slow. */
  const [ready, setReady] = useState(false);
  const [ended, setEnded] = useState(false);
  const [finale, setFinale] = useState(false);
  const [line, setLine] = useState(-1);
  const time = useRef(0);

  const player = useVideoPlayer(SOURCE, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.1;
    p.muted = !useSettings.getState().soundOn;
  });
  const plays = !held && !away && !ended;

  useEffect(() => {
    if (plays) player.play();
    else player.pause();
  }, [player, plays]);
  useEffect(() => setMuted(player, !soundOn), [player, soundOn]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setAway(state !== 'active'));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!plays || ready) return;
    const timer = setTimeout(onFail, PATIENCE);
    return () => clearTimeout(timer);
  }, [plays, ready, onFail]);

  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') onFail();
  });
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (FILM_HITS.some((hit) => time.current < hit && currentTime >= hit)) haptic('celebrate');
    time.current = currentTime;
    if (currentTime > 0) setReady(true);
    setLine(lineAt(currentTime));
    if (currentTime >= FILM_TITLE_DONE) setFinale(true);
  });
  useEventListener(player, 'playToEnd', () => {
    setEnded(true);
    setFinale(true);
  });

  const whole = Math.min(width, height * SHAPE);
  const wide = Math.min(Math.max(width, height * SHAPE), whole * MAX_ZOOM);
  const words = FILM[line];
  const who = words?.who ? SPEAKER[words.who] : null;
  const bottom = Math.max(insets.bottom, spacing.sm) + spacing.xs;

  return (
    <View style={styles.root}>
      <StatusBar style="light" hidden />
      <VideoView
        player={player}
        style={{ width: Math.min(width, wide), height: Math.min(height, wide / SHAPE) }}
        contentFit="cover"
        nativeControls={false}
        playsInline
        allowsPictureInPicture={false}
        accessible={false}
      />

      {/* A tap on the picture stops the film; another one goes on. */}
      <Pressable
        style={[StyleSheet.absoluteFill, styles.center, held && styles.dim]}
        onPress={() => {
          setStarted(true);
          setHeld((h) => !h);
        }}
        disabled={finale}
        accessibilityRole="button"
        accessibilityLabel={held ? 'Play the film' : 'Pause the film'}>
        {held ? (
          <>
            <View style={styles.play}>
              <Play size={40} color="#303047" fill="#303047" style={{ marginLeft: 6 }} />
            </View>
            <AppText variant="heading" color="#FFFFFF">
              {started ? 'Go on' : 'How it all began'}
            </AppText>
          </>
        ) : null}
      </Pressable>

      <View style={styles.bottom} pointerEvents="box-none">
        {words || finale ? (
          <LinearGradient
            colors={['rgba(12, 8, 40, 0)', 'rgba(12, 8, 40, 0.82)']}
            locations={[0, 0.7]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        ) : null}
        <View style={[styles.words, { paddingBottom: bottom }]} pointerEvents="box-none">
          {finale ? (
            <PopIn>
              <Button
                label={again ? 'Back to Thinkle' : 'Let’s play!'}
                iconRight={ArrowRight}
                variant="sunny"
                size="lg"
                onPress={onLeave}
                fullWidth
              />
            </PopIn>
          ) : words ? (
            <View
              style={styles.line}
              accessible
              accessibilityLiveRegion="polite"
              accessibilityLabel={who ? `${who.name} says: ${words.text}` : words.text}
              pointerEvents="none">
              {who ? (
                <View style={[styles.name, { backgroundColor: who.color }]}>
                  <AppText variant="caption" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
                    {who.name}
                  </AppText>
                </View>
              ) : null}
              <AppText color="#FFFFFF" style={styles.text}>
                {words.text}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>

      <View style={[styles.top, { paddingTop: insets.top + spacing.xs }]} pointerEvents="box-none">
        <View style={styles.row} pointerEvents="box-none">
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Sound"
            accessibilityState={{ checked: soundOn }}
            onPress={() => updateSettings({ soundOn: !soundOn })}
            hitSlop={6}
            style={[styles.pill, styles.round]}>
            {soundOn ? <Volume2 size={22} color="#FFFFFF" /> : <VolumeX size={22} color="#FFFFFF" />}
          </Pressable>
          {finale ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={again ? 'Close the film' : 'Skip the film'}
              onPress={onLeave}
              hitSlop={6}
              style={styles.pill}>
              <AppText variant="label" color="#FFFFFF" style={{ fontFamily: fonts.black }}>
                {again ? 'Close' : 'Skip'}
              </AppText>
              {again ? (
                <X size={16} color="#FFFFFF" strokeWidth={3} />
              ) : (
                <FastForward size={15} color="#FFFFFF" fill="#FFFFFF" />
              )}
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  dim: { backgroundColor: 'rgba(12, 8, 40, 0.5)' },
  play: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: palette.sunshine.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: spacing.md, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: maxContentWidth,
    minHeight: 48,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(20, 14, 60, 0.66)',
  },
  round: { width: 44, paddingHorizontal: 0 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  words: {
    width: '100%',
    maxWidth: maxContentWidth,
    paddingHorizontal: spacing.md,
    paddingTop: 56,
    minHeight: 150,
    justifyContent: 'flex-end',
  },
  line: { alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 62 },
  name: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill },
  text: {
    fontFamily: fonts.black,
    fontSize: 20,
    lineHeight: 27,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});

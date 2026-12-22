import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const STORAGE_KEY = 'kelimeler';

const COLORS = {
  background: '#E9EDF5',
  ink: '#16213D',
  muted: '#59647F',
  paper: '#FFFFFF',
  highlight: '#FFD84D',
  line: '#C9D1E0',
  danger: '#B3261E',
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <WordCards />
    </SafeAreaProvider>
  );
}

function WordCards() {
  const [words, setWords] = useState(null); // null: henüz yüklenmedi
  const [index, setIndex] = useState(0);
  const [form, setForm] = useState(null); // null: kapalı, {}: yeni kart, {id,...}: düzenleme
  const [error, setError] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => setWords(saved ? JSON.parse(saved) : []))
      .catch(() => setError('Kelimeler okunamadı. Uygulamayı kapatıp yeniden aç.'));
  }, []);

  // Önce telefona kaydeder, başarılı olursa ekranı günceller.
  async function update(nextWords, nextIndex) {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextWords));
      setWords(nextWords);
      setIndex(nextIndex);
      setForm(null);
      return true;
    } catch {
      return false;
    }
  }

  function saveWord(english, turkish) {
    if (form.id) {
      const next = words.map((w) => (w.id === form.id ? { ...w, english, turkish } : w));
      return update(next, index);
    }
    const next = [...words, { id: String(Date.now()), english, turkish }];
    return update(next, next.length - 1);
  }

  function deleteWord() {
    const next = words.filter((w) => w.id !== form.id);
    return update(next, Math.max(0, Math.min(index, next.length - 1)));
  }

  // Son karttan sonra başa, ilk karttan önce sona döner.
  function move(step) {
    setIndex((index + step + words.length) % words.length);
  }

  if (!words) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Text style={styles.hint}>{error}</Text>
      </SafeAreaView>
    );
  }

  const word = words[index];

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.counter}>{word ? `${index + 1} / ${words.length}` : ''}</Text>
        {word && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setForm(word)}
            style={styles.textButton}
          >
            <Text style={styles.textButtonLabel}>Düzenle</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.stage}>
        {word ? (
          // key sayesinde her yeni kart İngilizce yüzüyle açılır.
          <FlipCard key={word.id} word={word} />
        ) : (
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>Henüz kartın yok</Text>
            <Text style={styles.hint}>
              Bugün karşına çıkan ve bilmediğin ilk İngilizce kelimeyi ekle.
            </Text>
          </View>
        )}
      </View>

      {word && (
        <View style={styles.row}>
          <Button label="Önceki kart" onPress={() => move(-1)} disabled={words.length < 2} />
          <Button label="Sonraki kart" onPress={() => move(1)} disabled={words.length < 2} />
        </View>
      )}
      <View style={styles.row}>
        <Button primary label="Kelime ekle" onPress={() => setForm({})} />
      </View>

      <Modal
        visible={form !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setForm(null)}
      >
        {form && (
          <WordForm
            word={form}
            onSave={saveWord}
            onDelete={deleteWord}
            onCancel={() => setForm(null)}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

function FlipCard({ word }) {
  const [flipped, setFlipped] = useState(false);
  const turn = useRef(new Animated.Value(0)).current;

  function flip() {
    Animated.spring(turn, {
      toValue: flipped ? 0 : 1,
      friction: 9,
      tension: 50,
      useNativeDriver: true,
    }).start();
    setFlipped(!flipped);
  }

  const face = (from, to, opacity) => ({
    opacity: turn.interpolate({ inputRange: [0, 0.499, 0.5, 1], outputRange: opacity }),
    transform: [
      { perspective: 1200 },
      { rotateY: turn.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
    ],
  });

  return (
    <Pressable
      onPress={flip}
      style={styles.cardArea}
      accessibilityRole="button"
      accessibilityLabel={flipped ? word.turkish : word.english}
      accessibilityHint="Kartı çevirir"
    >
      <Animated.View style={[styles.card, face('0deg', '180deg', [1, 1, 0, 0])]}>
        <Text style={styles.language}>İngilizce</Text>
        <Text style={styles.word} adjustsFontSizeToFit numberOfLines={4}>
          {word.english}
        </Text>
        <Text style={styles.cardHint}>Anlamını görmek için dokun</Text>
      </Animated.View>
      <Animated.View
        style={[styles.card, styles.cardBack, face('180deg', '360deg', [0, 0, 1, 1])]}
      >
        <Text style={styles.language}>Türkçe</Text>
        <Text style={styles.word} adjustsFontSizeToFit numberOfLines={4}>
          {word.turkish}
        </Text>
        <Text style={styles.cardHint}>Geri çevirmek için dokun</Text>
      </Animated.View>
    </Pressable>
  );
}

function WordForm({ word, onSave, onDelete, onCancel }) {
  const [english, setEnglish] = useState(word.english ?? '');
  const [turkish, setTurkish] = useState(word.turkish ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [failed, setFailed] = useState(false);
  const turkishInput = useRef(null);
  const busy = useRef(false); // çift dokunuşta iki kez kaydetmeyi önler

  const ready = english.trim() !== '' && turkish.trim() !== '';

  async function run(action) {
    if (busy.current) return;
    busy.current = true;
    const ok = await action();
    busy.current = false;
    if (!ok) setFailed(true);
  }

  function save() {
    if (ready) run(() => onSave(english.trim(), turkish.trim()));
  }

  function remove() {
    if (confirmDelete) run(onDelete);
    else setConfirmDelete(true);
  }

  return (
    <ScrollView
      style={styles.form}
      contentContainerStyle={styles.formContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.formHeader}>
        <Text style={styles.formTitle}>{word.id ? 'Kartı düzenle' : 'Yeni kart'}</Text>
        <Pressable accessibilityRole="button" onPress={onCancel} style={styles.textButton}>
          <Text style={styles.textButtonLabel}>Vazgeç</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>İngilizce kelime</Text>
      <TextInput
        style={styles.input}
        accessibilityLabel="İngilizce kelime"
        value={english}
        onChangeText={setEnglish}
        autoFocus={!word.id}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={80}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => turkishInput.current?.focus()}
      />

      <Text style={styles.label}>Türkçe anlamı</Text>
      <TextInput
        ref={turkishInput}
        style={styles.input}
        accessibilityLabel="Türkçe anlamı"
        value={turkish}
        onChangeText={setTurkish}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={120}
        returnKeyType="done"
        onSubmitEditing={save}
      />

      {failed && <Text style={styles.error}>Kaydedilemedi. Tekrar dene.</Text>}

      <View style={styles.formRow}>
        <Button primary label="Kaydet" onPress={save} disabled={!ready} />
      </View>

      {word.id && (
        <Pressable accessibilityRole="button" onPress={remove} style={styles.delete}>
          <Text style={styles.deleteLabel}>
            {confirmDelete ? 'Silmek için tekrar dokun' : 'Kartı sil'}
          </Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function Button({ label, onPress, primary, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary && styles.buttonPrimary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonLabel, primary && styles.buttonLabelPrimary]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20, paddingBottom: 12 },
  center: { alignItems: 'center', justifyContent: 'center' },

  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counter: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  textButton: { minHeight: 44, justifyContent: 'center', paddingLeft: 16 },
  textButtonLabel: { fontSize: 17, color: COLORS.ink, textDecorationLine: 'underline' },

  stage: { flex: 1, justifyContent: 'center', paddingVertical: 12 },
  cardArea: { width: '100%', height: '100%', maxHeight: 440 },
  card: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    padding: 24,
    borderRadius: 24,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  },
  cardBack: { backgroundColor: COLORS.highlight },
  language: { fontSize: 15, fontWeight: '600', color: COLORS.ink },
  word: {
    width: '100%',
    fontSize: 44,
    fontWeight: '700',
    color: COLORS.ink,
    textAlign: 'center',
  },
  cardHint: { fontSize: 15, color: COLORS.ink, opacity: 0.75 },

  emptyTitle: { fontSize: 26, fontWeight: '700', color: COLORS.ink, marginBottom: 8 },
  hint: { fontSize: 17, lineHeight: 24, color: COLORS.muted, textAlign: 'center', maxWidth: 300 },

  row: { flexDirection: 'row', gap: 12, marginTop: 12 },
  button: {
    flex: 1,
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  buttonPrimary: { backgroundColor: COLORS.ink },
  buttonLabel: { fontSize: 17, fontWeight: '600', color: COLORS.ink },
  buttonLabelPrimary: { color: COLORS.paper },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.35 },

  form: { flex: 1, backgroundColor: COLORS.background },
  formContent: { padding: 20 },
  formHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  formTitle: { fontSize: 24, fontWeight: '700', color: COLORS.ink },
  label: { fontSize: 15, fontWeight: '600', color: COLORS.ink, marginTop: 20, marginBottom: 8 },
  input: {
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
    paddingHorizontal: 16,
    fontSize: 20,
    color: COLORS.ink,
  },
  error: { color: COLORS.danger, fontSize: 15, marginTop: 12 },
  formRow: { flexDirection: 'row', marginTop: 24 },
  delete: { minHeight: 54, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  deleteLabel: { fontSize: 17, fontWeight: '600', color: COLORS.danger },
});

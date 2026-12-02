// Filtros de Recetas y del mapa, igual que en la web: un botón "Filtros" abre un panel desde abajo
// con las listas cerradas (Destilado, Cómo lo quieres, Dificultad, Ocasión). Se abre una a la vez,
// cada una muestra lo elegido sin abrirla y se puede marcar más de una opción.
// Dentro de una lista vale cualquiera de lo marcado; entre listas, todas a la vez.
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, letra } from '../lib/tema';
import { Boton, Icono } from './ui';

export type Opcion = { valor: string; texto: string };
export type Lista = { id: string; nombre: string; opciones: Opcion[] };
export type Elegidos = Record<string, string[]>;

// Texto de la lista cerrada: el nombre, la opción elegida o "Nombre (2)", como en la web.
export function rotulo(l: Lista, elegidos: string[]): string {
  if (elegidos.length === 0) return l.nombre;
  if (elegidos.length === 1) return l.opciones.find((o) => o.valor === elegidos[0])?.texto ?? l.nombre;
  return `${l.nombre} (${elegidos.length})`;
}

export function BotonFiltros({ texto, activos, onPress }: { texto: string; activos: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={activos ? `${texto}, ${activos}` : texto}
      style={({ pressed }) => ({ minHeight: 50, paddingHorizontal: 16, borderRadius: 999, borderWidth: 2, borderColor: color.cassis, backgroundColor: activos ? color.cassis : color.blanco, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.85 : 1 })}>
      <Icono nombre="filtros" tam={18} grosor={2.5} tono={activos ? color.wasabi : color.cassis} />
      <Text style={{ fontFamily: letra.textoExtra, fontSize: 15, color: activos ? color.wasabi : color.cassis }}>{texto}</Text>
      {activos ? (
        <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: color.wasabi, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: letra.textoBlack, fontSize: 13, color: color.cassis }}>{activos}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function Casilla({ marcada }: { marcada: boolean }) {
  return (
    <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: color.cassis, backgroundColor: marcada ? color.cassis : color.blanco, alignItems: 'center', justifyContent: 'center' }}>
      {marcada ? <Icono nombre="check" tam={15} grosor={3} tono={color.wasabi} /> : null}
    </View>
  );
}

export function PanelFiltros({ visible, onCerrar, titulo, cerrar, listas, elegidos, onCambiar, soloVideo, video, onVideo, ver, borrar, onBorrar, activos }: {
  visible: boolean; onCerrar: () => void; titulo: string; cerrar: string;
  listas: Lista[]; elegidos: Elegidos; onCambiar: (id: string, valores: string[]) => void;
  soloVideo?: string; video?: boolean; onVideo?: (v: boolean) => void;
  ver: string; borrar: string; onBorrar: () => void; activos: number;
}) {
  const insets = useSafeAreaInsets();
  const [abierta, setAbierta] = useState<string | null>(null);
  const alternar = (id: string, v: string) => {
    const ya = elegidos[id] ?? [];
    onCambiar(id, ya.includes(v) ? ya.filter((x) => x !== v) : [...ya, v]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(53, 30, 40, 0.45)' }} onPress={onCerrar} accessibilityLabel={cerrar} />
        <View style={{ maxHeight: '85%', backgroundColor: color.crema, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 18, paddingHorizontal: 20, paddingBottom: 16 + insets.bottom }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <Text style={{ fontFamily: letra.titular, fontSize: 22, color: color.cassis, textTransform: 'uppercase' }}>{titulo}</Text>
            <Pressable onPress={onCerrar} accessibilityRole="button" accessibilityLabel={cerrar} hitSlop={6}
              style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: color.cassis, alignItems: 'center', justifyContent: 'center' }}>
              <Icono nombre="cerrar" tam={18} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 6 }} keyboardShouldPersistTaps="handled">
            {listas.map((l) => {
              const sel = elegidos[l.id] ?? [];
              const abiertaEsta = abierta === l.id;
              return (
                <View key={l.id} style={{ gap: 8 }}>
                  <Pressable onPress={() => setAbierta(abiertaEsta ? null : l.id)} accessibilityRole="button" accessibilityState={{ expanded: abiertaEsta }}
                    style={{ minHeight: 50, borderRadius: 999, borderWidth: 2, borderColor: color.cassis, backgroundColor: sel.length ? color.cassis : color.blanco, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: letra.textoExtra, fontSize: 15, color: sel.length ? color.wasabi : color.cassis }}>{rotulo(l, sel)}</Text>
                    <View style={{ transform: [{ rotate: abiertaEsta ? '180deg' : '0deg' }] }}>
                      <Icono nombre="abajo" tam={20} grosor={3} tono={sel.length ? color.wasabi : color.cassis} />
                    </View>
                  </Pressable>
                  {abiertaEsta ? (
                    <View style={{ borderRadius: 18, borderWidth: 2, borderColor: color.cassis, backgroundColor: color.blanco, padding: 6 }}>
                      {l.opciones.map((o) => {
                        const m = sel.includes(o.valor);
                        return (
                          <Pressable key={o.valor} onPress={() => alternar(l.id, o.valor)} accessibilityRole="checkbox" accessibilityState={{ checked: m }}
                            style={({ pressed }) => ({ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: pressed ? color.crema : 'transparent' })}>
                            <Casilla marcada={m} />
                            <Text style={{ fontFamily: letra.textoExtra, fontSize: 15, color: color.cassis }}>{o.texto}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            })}
            {soloVideo && onVideo ? <Pressable onPress={() => onVideo(!video)} accessibilityRole="checkbox" accessibilityState={{ checked: video }}
              style={{ minHeight: 50, borderRadius: 999, borderWidth: 2, borderColor: color.cassis, backgroundColor: video ? color.cassis : color.blanco, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icono nombre="play" tam={16} tono={video ? color.wasabi : color.cassis} relleno={video ? color.wasabi : color.cassis} />
              <Text style={{ fontFamily: letra.textoExtra, fontSize: 15, color: video ? color.wasabi : color.cassis }}>{soloVideo}</Text>
            </Pressable> : null}
          </ScrollView>
          <View style={{ gap: 6, marginTop: 12 }}>
            <Boton onPress={onCerrar}>{ver}</Boton>
            {activos ? (
              <Pressable onPress={onBorrar} accessibilityRole="button" style={{ alignSelf: 'center', padding: 8 }}>
                <Text style={{ fontFamily: letra.textoExtra, fontSize: 14, color: color.cassis, textDecorationLine: 'underline' }}>{borrar}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Lo elegido, en pastillas debajo del buscador, para quitarlo con un toque.
export type Pastilla = { clave: string; texto: string; quitar: () => void };
export function Pastillas({ items, quitar, borrar, onBorrar }: { items: Pastilla[]; quitar: string; borrar: string; onBorrar: () => void }) {
  if (!items.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
      {items.map((p) => (
        <Pressable key={p.clave} onPress={p.quitar} accessibilityRole="button" accessibilityLabel={`${quitar} ${p.texto}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: color.beige }}>
          <Text style={{ fontFamily: letra.textoExtra, fontSize: 14, color: color.cassis }}>{p.texto}</Text>
          <Icono nombre="cerrar" tam={14} grosor={3} />
        </Pressable>
      ))}
      {items.length > 1 ? (
        <Pressable onPress={onBorrar} accessibilityRole="button" style={{ padding: 6 }}>
          <Text style={{ fontFamily: letra.textoExtra, fontSize: 14, color: color.cassis, textDecorationLine: 'underline' }}>{borrar}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Pastillas a partir de las listas y lo elegido en cada una.
export function pastillasDe(listas: Lista[], elegidos: Elegidos, cambiar: (id: string, v: string[]) => void): Pastilla[] {
  return listas.flatMap((l) => (elegidos[l.id] ?? []).map((v) => ({
    clave: `${l.id}-${v}`, texto: rotulo(l, [v]),
    quitar: () => cambiar(l.id, (elegidos[l.id] ?? []).filter((x) => x !== v)),
  })));
}

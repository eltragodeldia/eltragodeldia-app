import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mapa, type MapaRef } from '../../components/Mapa';
import { BotonFiltros, PanelFiltros, Pastillas, pastillasDe, type Elegidos, type Lista } from '../../components/Filtros';
import { BotonIcono, Icono, Texto, Titular } from '../../components/ui';
import { OCASIONES, cumpleOcasion } from '../../lib/compartido/ocasiones';
import { CATEGORIAS_LUGAR, TIPOS_LUGAR, type Lugar } from '../../lib/compartido/tipos';
import { useEstado } from '../../lib/estado';
import { buscar } from '../../lib/compartido/buscar';
import { COLOR_TIPO, distanciaKm } from '../../lib/lugares';
import { valor } from '../../lib/textos';
import { color, letra } from '../../lib/tema';

const VACIO: Elegidos = { barrio: [], tipo: [], para: [], estilo: [] };

export default function Lugares() {
  const { t, idioma, lugares } = useEstado();
  const m = t.mapa;
  const mapa = useRef<MapaRef>(null);
  const [elegidos, setElegidos] = useState<Elegidos>(VACIO);
  const [panel, setPanel] = useState(false);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [yo, setYo] = useState<{ lat: number; lng: number } | null>(null);
  // Las mismas listas que el mapa de la web: Barrio, Tipo de lugar, ¿Para qué? y Estilo.
  // "Para una cita" y "Primera vez en Miami" no salen en Estilo porque ya están en ¿Para qué?.
  const listas: Lista[] = useMemo(() => {
    const barrios = [...new Set(lugares.map((l) => l.barrio).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'es'));
    const tipos = TIPOS_LUGAR.filter((x) => lugares.some((l) => l.tipo === x));
    const planes = OCASIONES.filter((o) => lugares.some((l) => cumpleOcasion(l, o.id)));
    const estilos = CATEGORIAS_LUGAR.filter((c) => !['Para una cita', 'Primera vez en Miami'].includes(c) && lugares.some((l) => (l.categorias ?? []).includes(c)));
    return [
      ...(barrios.length ? [{ id: 'barrio', nombre: m.barrio, opciones: barrios.map((b) => ({ valor: b, texto: b })) }] : []),
      { id: 'tipo', nombre: m.tipo, opciones: tipos.map((x) => ({ valor: x, texto: valor(x, idioma) })) },
      { id: 'para', nombre: m.para, opciones: planes.map((o) => ({ valor: o.id, texto: o[idioma] })) },
      { id: 'estilo', nombre: m.estilo, opciones: estilos.map((c) => ({ valor: c, texto: valor(c, idioma) })) },
    ];
  }, [lugares, idioma, m]);
  const cambiar = (id: string, v: string[]) => setElegidos((e) => ({ ...e, [id]: v }));
  const activos = Object.values(elegidos).reduce((n, v) => n + v.length, 0);

  const lista = useMemo(() => {
    const { barrio, tipo, para, estilo } = elegidos;
    // Dentro de una lista vale cualquiera de lo marcado; entre listas, todas a la vez. Igual que la web.
    const base = lugares.filter((l) =>
      (!barrio.length || barrio.includes(l.barrio ?? '')) &&
      (!tipo.length || tipo.includes(l.tipo)) &&
      (!para.length || para.some((o) => cumpleOcasion(l, o))) &&
      (!estilo.length || estilo.some((c) => (l.categorias ?? []).includes(c))));
    const f = buscar(q, base, (l) => ({ nombre: l.nombre, extra: [l.barrio, l.ciudad, l.pedido].filter(Boolean).join(' ') }));
    if (!yo || q.trim()) return f;
    return [...f].sort((a, c) => (a.lat == null ? 1e9 : distanciaKm(yo, { lat: a.lat, lng: a.lng! })) - (c.lat == null ? 1e9 : distanciaKm(yo, { lat: c.lat, lng: c.lng! })));
  }, [lugares, elegidos, q, yo]);

  const cerca = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setYo({ lat: p.coords.latitude, lng: p.coords.longitude });
    mapa.current?.centrar(p.coords.latitude, p.coords.longitude);
  };

  const fila = (l: Lugar) => {
    const km = yo && l.lat != null ? distanciaKm(yo, { lat: l.lat, lng: l.lng! }) : null;
    return (
      <Pressable onPress={() => router.push(`/lugar/${l.slug}`)} accessibilityRole="link"
        style={{ backgroundColor: sel === l.slug ? color.beige : color.blanco, borderWidth: 1, borderColor: color.beige, borderRadius: 20, padding: 14, gap: 6, marginHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: COLOR_TIPO[l.tipo] ?? color.cassis }} />
          <Texto tam={16} peso="black" estilo={{ flex: 1 }} lineas={1}>{l.nombre}</Texto>
          {km != null ? <Texto tam={12} peso="bold" tono={color.gris}>{km < 10 ? km.toFixed(1) : Math.round(km)} km</Texto> : null}
        </View>
        <Texto tam={12} peso="bold" tono={color.gris}>{[valor(l.tipo, idioma), l.barrio, l.ciudad].filter(Boolean).join(' · ')}</Texto>
        {l.pedido ? <Texto tam={14} lineas={2}><Texto tam={14} peso="black">{m.pedir}: </Texto>{l.pedido}</Texto> : null}
      </Pressable>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: color.crema }}>
      <FlatList
        data={lista}
        keyExtractor={(l) => l.slug}
        contentContainerStyle={{ paddingBottom: 30, gap: 10 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 4 }}>
            <View style={{ paddingHorizontal: 20, gap: 10 }}>
              <BotonIcono nombre="atras" etiqueta={m.volver} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
              <Titular>{m.titulo}</Titular>
              <Texto>{m.lead}</Texto>
            </View>
            <View>
              <Mapa ref={mapa} lugares={lista} alto={300} seleccionado={sel} onSelect={(s) => { if (sel === s) router.push(`/lugar/${s}`); else setSel(s); }} ubicacion={Boolean(yo)} />
              <Pressable onPress={cerca} accessibilityRole="button" style={{ position: 'absolute', right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.crema, borderRadius: 999, paddingHorizontal: 14, minHeight: 40, borderWidth: 2, borderColor: color.cassis }}>
                <Icono nombre="mapa" tam={16} /><Texto tam={13} peso="black">{m.cerca}</Texto>
              </Pressable>
            </View>
            <View style={{ paddingHorizontal: 20, gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 16, borderRadius: 999, borderWidth: 2, borderColor: color.cassis, backgroundColor: color.blanco }}>
                  <Icono nombre="recetas" tam={18} />
                  <TextInput value={q} onChangeText={setQ} placeholder={m.buscar} placeholderTextColor={color.gris} accessibilityLabel={m.buscar} style={{ flex: 1, fontFamily: letra.texto, fontSize: 15, color: color.cassis, paddingVertical: 10 }} />
                </View>
                <BotonFiltros texto={m.filtros} activos={activos} onPress={() => setPanel(true)} />
              </View>
              <Pastillas items={pastillasDe(listas, elegidos, cambiar)} quitar={m.quitar} borrar={m.borrar} onBorrar={() => setElegidos(VACIO)} />
            </View>
            <Texto tam={13} peso="extra" tono={color.gris} estilo={{ paddingHorizontal: 20 }}>{m.lugares(lista.length)}</Texto>
          </View>
        }
        ListEmptyComponent={<Texto tono={color.gris} estilo={{ paddingHorizontal: 20 }}>{m.ninguno}</Texto>}
        renderItem={({ item }) => fila(item)}
      />
      <PanelFiltros
        visible={panel} onCerrar={() => setPanel(false)} titulo={m.filtros} cerrar={m.cerrar}
        listas={listas} elegidos={elegidos} onCambiar={cambiar}
        ver={m.ver(lista.length)} borrar={m.borrar} onBorrar={() => setElegidos(VACIO)} activos={activos}
      />
    </SafeAreaView>
  );
}

import { useLocalSearchParams, useScrollToTop } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BotonFiltros, PanelFiltros, rotulo, type Elegidos, type Lista } from '../../components/FiltrosRecetas';
import { TarjetaReceta } from '../../components/TarjetaReceta';
import { Icono, Texto, Titular } from '../../components/ui';
import { buscar } from '../../lib/compartido/buscar';
import { NOMBRE_SABOR, SABORES, sabores } from '../../lib/compartido/sabores';
import { DESTILADOS, DIFICULTADES } from '../../lib/compartido/tipos';
import { useEstado } from '../../lib/estado';
import { valor } from '../../lib/textos';
import { color, letra } from '../../lib/tema';

const VACIO: Elegidos = { destilado: [], sabor: [], dificultad: [], ocasion: [] };

export default function Recetas() {
  const { t, idioma, recetas } = useEstado();
  const [q, setQ] = useState('');
  // ?d= llega desde Inicio ("Por destilado") y deja ese destilado elegido.
  const { d } = useLocalSearchParams<{ d?: string }>();
  const [elegidos, setElegidos] = useState<Elegidos>({ ...VACIO, destilado: d ? [d] : [] });
  const [video, setVideo] = useState(false);
  const [panel, setPanel] = useState(false);
  useEffect(() => { if (d) setElegidos((e) => ({ ...e, destilado: [d] })); }, [d]);
  const ref = useRef<FlatList<(typeof recetas)[number]>>(null);
  useScrollToTop(ref);

  const ocasionDe = (r: (typeof recetas)[number]) => (idioma === 'en' ? r.ocasion_en ?? r.ocasion : r.ocasion) ?? '';
  const listas: Lista[] = useMemo(() => {
    const dest = DESTILADOS.filter((x) => recetas.some((r) => r.destilado === x));
    const ocas = [...new Set(recetas.map(ocasionDe).filter(Boolean))];
    return [
      { id: 'destilado', nombre: t.recetas.destilado, opciones: dest.map((x) => ({ valor: x, texto: valor(x, idioma) })) },
      { id: 'sabor', nombre: t.recetas.sabor, opciones: SABORES.map((x) => ({ valor: x, texto: NOMBRE_SABOR[idioma][x] })) },
      { id: 'dificultad', nombre: t.recetas.dificultad, opciones: DIFICULTADES.map((x) => ({ valor: x, texto: valor(x, idioma) })) },
      ...(ocas.length ? [{ id: 'ocasion', nombre: t.recetas.ocasion, opciones: ocas.map((o) => ({ valor: o, texto: o })) }] : []),
    ];
  }, [recetas, idioma, t]);

  const lista = useMemo(() => {
    const { destilado, sabor, dificultad, ocasion } = elegidos;
    // Dentro de un filtro, cualquiera de lo elegido (Ron o Tequila); los sabores se suman (cítrico y refrescante). Igual que la web.
    const base = recetas.filter((r) =>
      (!destilado.length || destilado.includes(r.destilado)) &&
      (!dificultad.length || dificultad.includes(r.dificultad)) &&
      (!ocasion.length || ocasion.includes(ocasionDe(r))) &&
      (!video || !!r.video_url) &&
      (!sabor.length || sabor.every((x) => (sabores(r) as string[]).includes(x))));
    return buscar(q, base, (r) => ({ nombre: r.nombre, alias: r.alias, extra: [r.destilado, valor(r.destilado, idioma), ...r.ingredientes.map((i) => i.ingrediente)].join(' ') }));
  }, [recetas, q, elegidos, video, idioma]);

  const activos = Object.values(elegidos).reduce((n, v) => n + v.length, 0) + (video ? 1 : 0);
  // Lo elegido, en pastillas debajo del buscador, para quitarlo con un toque.
  const pastillas: { clave: string; texto: string; quitar: () => void }[] = [
    ...listas.flatMap((l) => (elegidos[l.id] ?? []).map((v) => ({
      clave: `${l.id}-${v}`, texto: rotulo(l, [v]),
      quitar: () => setElegidos((e) => ({ ...e, [l.id]: e[l.id].filter((x) => x !== v) })),
    }))),
    ...(video ? [{ clave: 'video', texto: t.recetas.soloVideo, quitar: () => setVideo(false) }] : []),
  ];
  const borrarTodo = () => { setElegidos(VACIO); setVideo(false); };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: color.crema }}>
      <FlatList
        ref={ref}
        data={lista}
        keyExtractor={(r) => r.slug}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 4 }}>
            <Titular>{t.recetas.titulo}</Titular>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 16, borderRadius: 999, borderWidth: 2, borderColor: color.cassis, backgroundColor: color.blanco }}>
                <Icono nombre="recetas" tam={20} />
                <TextInput value={q} onChangeText={setQ} placeholder={t.recetas.buscar} placeholderTextColor={color.gris} accessibilityLabel={t.recetas.buscar}
                  style={{ flex: 1, fontFamily: letra.texto, fontSize: 15, color: color.cassis, paddingVertical: 10 }} returnKeyType="search" />
              </View>
              <BotonFiltros texto={t.recetas.filtros} activos={activos} onPress={() => setPanel(true)} />
            </View>
            {pastillas.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                {pastillas.map((p) => (
                  <Pressable key={p.clave} onPress={p.quitar} accessibilityRole="button" accessibilityLabel={`${t.recetas.quitar} ${p.texto}`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: color.beige }}>
                    <Text style={{ fontFamily: letra.textoExtra, fontSize: 14, color: color.cassis }}>{p.texto}</Text>
                    <Icono nombre="cerrar" tam={14} grosor={3} />
                  </Pressable>
                ))}
                {pastillas.length > 1 ? (
                  <Pressable onPress={borrarTodo} accessibilityRole="button" style={{ padding: 6 }}>
                    <Text style={{ fontFamily: letra.textoExtra, fontSize: 14, color: color.cassis, textDecorationLine: 'underline' }}>{t.recetas.borrar}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={<Texto tono={color.gris}>{t.recetas.ninguna}</Texto>}
        renderItem={({ item }) => <TarjetaReceta r={item} />}
      />
      <PanelFiltros
        visible={panel} onCerrar={() => setPanel(false)} titulo={t.recetas.filtros} cerrar={t.recetas.cerrar}
        listas={listas} elegidos={elegidos} onCambiar={(id, v) => setElegidos((e) => ({ ...e, [id]: v }))}
        soloVideo={t.recetas.soloVideo} video={video} onVideo={setVideo}
        ver={t.recetas.ver(lista.length)} borrar={t.recetas.borrar} onBorrar={borrarTodo} activos={activos}
      />
    </SafeAreaView>
  );
}

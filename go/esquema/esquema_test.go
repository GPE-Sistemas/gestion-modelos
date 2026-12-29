package esquema

import (
	"encoding/json"
	"slices"
	"testing"
)

func cargarParaTest(t *testing.T) *Registro {
	t.Helper()
	r, err := Cargar()
	if err != nil {
		t.Fatalf("Cargar: %v", err)
	}
	return r
}

func TestCargarIndexaLasEntidadesPorColeccionYPorSchema(t *testing.T) {
	r := cargarParaTest(t)

	if n := len(r.Todas()); n < 80 {
		t.Errorf("Todas() devolvió %d entidades; esperaba al menos 80", n)
	}

	m, ok := r.PorColeccion("activos")
	if !ok {
		t.Fatal(`PorColeccion("activos") no encontró la entidad`)
	}
	if m.Schema != "ActivoSchema" {
		t.Errorf("Schema = %q; esperaba ActivoSchema", m.Schema)
	}

	porSchema, ok := r.PorSchema("ActivoSchema")
	if !ok {
		t.Fatal(`PorSchema("ActivoSchema") no encontró la entidad`)
	}
	if porSchema != m {
		t.Error("PorColeccion y PorSchema devolvieron instancias distintas")
	}
}

func TestFieldsTraeLosPathsTopLevelSinID(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("activos")

	// Muestras del ActivoSchema: campos de datos y un populate declarado.
	for _, esperado := range []string{"idCliente", "vehiculo", "idTracker", "fechaAlta"} {
		if !slices.Contains(m.Fields, esperado) {
			t.Errorf("Fields no tiene %q", esperado)
		}
	}
	// _id lo maneja Mongo: nunca va en Fields (el motor lo acepta aparte).
	if slices.Contains(m.Fields, "_id") {
		t.Error("Fields incluye _id y no debería")
	}
	// Los virtuals declarados (x-populate) NO son paths del documento: el
	// strict mode que replica el motor los descartaría de un body, y el
	// activos/meta.go escrito a mano no los declara. La aserción NEGATIVA es
	// tan necesaria como la positiva: sin ella, un Fields que incluye los
	// cuatro virtuals pasa el test igual.
	for _, virtual := range []string{"cliente", "ancestros", "grupo", "tracker"} {
		if slices.Contains(m.Fields, virtual) {
			t.Errorf("Fields incluye el virtual %q: es un x-populate, no un path del documento", virtual)
		}
	}
	if !slices.IsSorted(m.Fields) {
		t.Error("Fields tiene que venir ordenado para que el diff contra el meta sea estable")
	}
}

func TestArrayFieldsSonLosArraysTopLevelPersistidos(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("activos")

	if !slices.Contains(m.ArrayFields, "idsAncestros") {
		t.Error("ArrayFields no tiene idsAncestros")
	}
	// `ancestros` es un x-populate (virtual): no es un path del documento, así
	// que Mongoose no lo inicializa a [].
	if slices.Contains(m.ArrayFields, "ancestros") {
		t.Error("ArrayFields incluye el virtual `ancestros` y no debería")
	}
	// `vehiculo` es un objeto, no un array.
	if slices.Contains(m.ArrayFields, "vehiculo") {
		t.Error("ArrayFields incluye `vehiculo`, que es un objeto")
	}
}

func TestFieldTypesCasteaLosTiposDeLaAnotacion(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("activos")

	casos := map[string]FieldType{
		"idCliente":                     ObjectID,
		"idsAncestros":                  ObjectIDArray,
		"fechaAlta":                     Date,
		"puedeSolicitarServicioTecnico": Bool,
		// El setter gana sobre el tipo: Mongoose lo aplica también al castear.
		"vehiculo.patente": Uppercase,
		// Dot-paths del sub-schema Vehiculo.
		"vehiculo.idChofer":             ObjectID,
		"vehiculo.idsRecorridos":        ObjectIDArray,
		"vehiculo.dentroDelRecorrido":   Bool,
		"vehiculo.capacidadCombustible": Number,
	}
	for path, esperado := range casos {
		if real, ok := m.FieldTypes[path]; !ok {
			t.Errorf("FieldTypes no tiene %q (esperaba %v)", path, esperado)
		} else if real != esperado {
			t.Errorf("FieldTypes[%q] = %v; esperaba %v", path, real, esperado)
		}
	}
}

func TestFieldTypesNoBajaDentroDeUnMixed(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("temas")

	// `payload` es @Prop({type: Object}) en el legacy: adentro de un Mixed
	// Mongoose no declara nada, así que no castea esos paths. Si el emisor
	// bajara igual, inventaría casteos que el legacy nunca tuvo.
	for path := range m.FieldTypes {
		if len(path) > len("payload.") && path[:len("payload.")] == "payload." {
			t.Errorf("FieldTypes tiene %q, que está adentro de un Mixed", path)
		}
	}
}

func TestFieldTypesCasteaElIDDeUnSubdocumentoConID(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("recorridos")

	// `paradas` es el único sub-documento CON _id del legacy: el front filtra
	// recorridos por {paradas._id}, así que ese path necesita el casteo.
	if real, ok := m.FieldTypes["paradas._id"]; !ok || real != ObjectID {
		t.Errorf("FieldTypes[\"paradas._id\"] = %v, %v; esperaba objectId, true", real, ok)
	}
	if real := m.FieldTypes["paradas.tiempoParada"]; real != Number {
		t.Errorf("FieldTypes[\"paradas.tiempoParada\"] = %v; esperaba number", real)
	}
}

func TestVirtualsTraduceElRefDeSchemaAColeccion(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("activos")

	// schema.virtual('cliente', {ref: 'Cliente', localField: 'idCliente'})
	v, ok := m.Virtuals["cliente"]
	if !ok {
		t.Fatal("Virtuals no tiene `cliente`")
	}
	// El x-populate de zod dice 'ClienteSchema'; el consumidor necesita el
	// nombre de la COLECCIÓN.
	if v.Ref != "clientes" {
		t.Errorf("Virtuals[cliente].Ref = %q; esperaba clientes", v.Ref)
	}
	if v.LocalField != "idCliente" || v.ForeignField != "_id" || !v.JustOne {
		t.Errorf("Virtuals[cliente] = %+v", v)
	}
}

func TestVirtualsDeUnXRefPopulaElPathEnSuLugar(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("activos")

	// Un @Prop({ref}) hace que Mongoose popule el path del id EN SU LUGAR:
	// el virtual se llama igual que el path y su localField es él mismo.
	v, ok := m.Virtuals["idCliente"]
	if !ok {
		t.Fatal("Virtuals no tiene `idCliente` (el populate por @Prop({ref}))")
	}
	if v.LocalField != "idCliente" {
		t.Errorf("Virtuals[idCliente].LocalField = %q; con x-ref es el path mismo", v.LocalField)
	}
	if v.Ref != "clientes" || !v.JustOne {
		t.Errorf("Virtuals[idCliente] = %+v", v)
	}

	// Y en su versión array, justOne tiene que ser false.
	if v := m.Virtuals["idsAncestros"]; v.JustOne {
		t.Errorf("Virtuals[idsAncestros].JustOne = true; es un array")
	}
}

func TestVirtualsAnidadosLlevanElLocalFieldAbsoluto(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("activos")

	// En zod el localField va RELATIVO al sub-documento (`idChofer` en
	// VehiculoSchema); el motor resuelve los populates contra la raíz del
	// documento, así que necesita el path absoluto.
	v, ok := m.Virtuals["vehiculo.chofer"]
	if !ok {
		t.Fatal("Virtuals no tiene `vehiculo.chofer`")
	}
	if v.LocalField != "vehiculo.idChofer" {
		t.Errorf("Virtuals[vehiculo.chofer].LocalField = %q; esperaba vehiculo.idChofer", v.LocalField)
	}
	if v.Ref != "usuarios" {
		t.Errorf("Virtuals[vehiculo.chofer].Ref = %q; esperaba usuarios", v.Ref)
	}
}

func TestSubSchemasSonSoloLosSubDocumentosReales(t *testing.T) {
	r := cargarParaTest(t)

	activos, _ := r.PorColeccion("activos")
	if got := activos.SubSchemas; len(got) != 1 || got[0] != "vehiculo" {
		t.Errorf("activos.SubSchemas = %v; esperaba [vehiculo]", got)
	}
	recorridos, _ := r.PorColeccion("recorridos")
	if got := recorridos.SubSchemas; len(got) != 1 || got[0] != "paradas" {
		t.Errorf("recorridos.SubSchemas = %v; esperaba [paradas]", got)
	}

	// Un @Prop({type: Object}) NO es un sub-schema: en un update se reemplaza
	// entero, que es lo que se quiere de un blob. Solo un sub-schema real se
	// aplana a dot-paths para no pisar el resto del subdocumento.
	temas, _ := r.PorColeccion("temas")
	if len(temas.SubSchemas) != 0 {
		t.Errorf("temas.SubSchemas = %v; `payload` es Mixed, no un sub-schema", temas.SubSchemas)
	}

	// Y en TODO el bundle no puede haber otros que estos: si aparece uno
	// nuevo, el motor de gestion-datos-go va a empezar a aplanar un objeto que
	// hoy reemplaza entero, que es un cambio de comportamiento de escritura.
	// Sumar uno a la lista es una decisión, no un trámite.
	//
	// Los de facturación (contrataciones, facturacionclientes.datosFiscales,
	// liquidaciones, precios) son sub-schemas reales a propósito: llevan
	// fechas y ObjectIds adentro que tienen que castearse. Como Mixed
	// quedarían string y una comparación contra Date daría siempre falso.
	//
	// configperfils.migracion ({idsOrigen, pendiente}) es sub-schema real para
	// que idsOrigen se castee a ObjectId y para poder apagar `pendiente` sin
	// reescribir idsOrigen.
	//
	// ventas.lineas lleva ObjectIds (producto y artículo) que tienen que castearse,
	// igual que operacionstocks.lineas.
	permitidos := []string{
		"activos.vehiculo",
		"configperfils.migracion",
		"contrataciones.alcance",
		"dashcams.canales",
		"dashcams.configVideo",
		"dashcams.equipo",
		"facturacionclientes.datosFiscales",
		"facturacionclientes.pagadoresPorServicio",
		"liquidaciones.destino",
		"liquidaciones.emisor",
		"liquidaciones.lineas",
		"liquidaciones.porAlicuota",
		"liquidaciones.tipoCambio",
		"operacionstocks.firma",
		"operacionstocks.lineas",
		"operacionstocks.referencia",
		"precios.ajuste",
		"precios.descuento",
		"precios.escalas",
		"recorridos.paradas",
		"recorridosdinamicos.detalleCumplimiento",
		"recorridosdinamicos.paradas",
		"saldostocks.lugar",
		"trackers.t1000b",
		"ventas.lineas",
	}
	var hay []string
	for _, m := range r.Todas() {
		for _, s := range m.SubSchemas {
			hay = append(hay, m.Collection+"."+s)
		}
	}
	slices.Sort(hay)
	if !slices.Equal(hay, permitidos) {
		t.Errorf("SubSchemas del bundle = %v; esperaba %v", hay, permitidos)
	}
}

func TestVirtualsBajaDentroDeUnMixedPorqueUnMixedNoApagaLosVirtuals(t *testing.T) {
	m, _ := cargarParaTest(t).PorColeccion("eventogenericos")

	// `detallesEmergencias` es Mixed: no se castea nada de adentro (tarea 4),
	// pero los schema.virtual() se declaran APARTE del @Prop y sí existen.
	v, ok := m.Virtuals["detallesEmergencias.hospital"]
	if !ok {
		t.Fatal("Virtuals no tiene `detallesEmergencias.hospital`")
	}
	if v.LocalField != "detallesEmergencias.idHospital" {
		t.Errorf("LocalField = %q; esperaba detallesEmergencias.idHospital", v.LocalField)
	}
	// Y el casteo sigue apagado ahí adentro.
	if ft, hay := m.FieldTypes["detallesEmergencias.idHospital"]; hay {
		t.Errorf("FieldTypes tiene detallesEmergencias.idHospital = %v, y está en un Mixed", ft)
	}
}

func TestNodoJSONAceptaBooleanSchemas(t *testing.T) {
	// z.tuple emite `"prefixItems": [...], "items": false`.
	var n nodoJSON
	if err := json.Unmarshal([]byte(`{"type":"array","prefixItems":[{"type":"number"}],"items":false}`), &n); err != nil {
		t.Fatalf("Unmarshal: %v", err)
	}
	if n.Items == nil || n.Items.Tipo != "" {
		t.Errorf("items:false debería quedar como nodo vacío, quedó %+v", n.Items)
	}
}

func TestTipoJSONComoArray(t *testing.T) {
	casos := map[string]tipoJSON{
		`"string"`:                   "string",
		`["boolean","null"]`:         "boolean",
		`["null","number"]`:          "number",
		`["string","number"]`:        "",
		`["string","number","null"]`: "",
	}
	for in, esperado := range casos {
		var n nodoJSON
		if err := json.Unmarshal([]byte(`{"type":`+in+`}`), &n); err != nil {
			t.Fatalf("Unmarshal %s: %v", in, err)
		}
		if n.Tipo != esperado {
			t.Errorf("type %s → %q; esperaba %q", in, n.Tipo, esperado)
		}
	}
}

func TestTipoNoNuloResuelveElNullable(t *testing.T) {
	casos := map[string]tipoJSON{
		`[{"type":"boolean"},{"type":"null"}]`:                  "boolean",
		`[{"type":"string"},{"type":"number"},{"type":"null"}]`: "",
		`[{"type":"null"}]`:                                     "",
	}
	for in, esperado := range casos {
		var n nodoJSON
		if err := json.Unmarshal([]byte(`{"anyOf":`+in+`}`), &n); err != nil {
			t.Fatalf("Unmarshal %s: %v", in, err)
		}
		if real := tipoNoNulo(&n); real != esperado {
			t.Errorf("anyOf %s → %q; esperaba %q", in, real, esperado)
		}
	}
}

import { useEffect, useRef, useState } from 'react'
import { Camera, ScanSearch, Search, ShoppingCart, Tag, Package, Loader2, X } from 'lucide-react'
import Layout from '../../components/Layout'
import { supabase } from '../../lib/supabase'
import { useCartStore } from '../../store/useCartStore'
import { formatCurrency } from '../../lib/currencyFormatter'
import toast from 'react-hot-toast'
import { searchProductsByImage } from '../../lib/imageSearchService'

export default function ClienteCatalogo() {
  const { addItem } = useCartStore()
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategoria, setSelectedCategoria] = useState('todas')
  const [showPromociones, setShowPromociones] = useState(false)
  const [imageSearch, setImageSearch] = useState({ loading: false, preview: '', searchText: '', matches: [] })
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraDevices, setCameraDevices] = useState([])
  const [selectedCameraId, setSelectedCameraId] = useState('')
  const imageInputRef = useRef(null)
  const cameraVideoRef = useRef(null)
  const cameraStreamRef = useRef(null)

  useEffect(() => {
    loadCategorias()
    loadProductos()
  }, [selectedCategoria, showPromociones])

  const stopCamera = () => {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
    cameraStreamRef.current = null
    if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null
  }

  const closeCamera = () => {
    setCameraOpen(false)
    setCameraDevices([])
    setSelectedCameraId('')
  }

  useEffect(() => {
    if (!cameraOpen) {
      stopCamera()
      setCameraDevices([])
      setSelectedCameraId('')
      return undefined
    }

    let cancelled = false
    const loadCameraDevices = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Tu navegador no permite acceder a la cámara')
        }

        // Primero solicitamos permiso para que el navegador revele los nombres
        // reales de las cámaras conectadas.
        const permissionStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        permissionStream.getTracks().forEach((track) => track.stop())

        const devices = (await navigator.mediaDevices.enumerateDevices())
          .filter((device) => device.kind === 'videoinput')
          .map((device, index) => ({
            ...device,
            label: device.label || `Cámara ${index + 1}`,
          }))

        if (cancelled) {
          return
        }

        setCameraDevices(devices)
        setSelectedCameraId((currentId) => (
          currentId && devices.some((device) => device.deviceId === currentId)
            ? currentId
            : devices[0]?.deviceId || ''
        ))
        if (devices.length === 0) {
          throw new Error('No se encontraron cámaras disponibles')
        }
      } catch (error) {
        console.error('No se pudieron cargar las cámaras:', error)
        closeCamera()
        toast.error(error.message || 'No se pudo acceder a la cámara')
      }
    }

    loadCameraDevices()
    return () => {
      cancelled = true
    }
  }, [cameraOpen])

  useEffect(() => {
    if (!cameraOpen || !selectedCameraId) return undefined

    let cancelled = false
    const startSelectedCamera = async () => {
      try {
        stopCamera()
        const selectedConstraints = {
          video: {
            // `ideal` funciona mejor con webcams virtuales como Iriun y sigue
            // priorizando la cámara elegida en el selector.
            deviceId: { ideal: selectedCameraId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        }

        let stream
        try {
          stream = await navigator.mediaDevices.getUserMedia(selectedConstraints)
        } catch (firstError) {
          // Algunos navegadores exigen el deviceId como string y no como
          // restricción ideal; se intenta nuevamente con ese formato.
          stream = await navigator.mediaDevices.getUserMedia({
            video: { deviceId: selectedCameraId, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          }).catch(() => {
            throw firstError
          })
        }

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        cameraStreamRef.current = stream
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream
          await cameraVideoRef.current.play()
        }
      } catch (error) {
        console.error('No se pudo iniciar la cámara seleccionada:', error)
        const detail = error?.name === 'NotReadableError'
          ? 'La cámara está siendo usada por otra aplicación.'
          : error?.name === 'NotAllowedError'
            ? 'El navegador bloqueó el permiso de cámara.'
            : error?.message || 'Revisa que la cámara esté conectada.'
        toast.error(`No se pudo iniciar la cámara seleccionada. ${detail}`)
      }
    }

    startSelectedCamera()
    return () => {
      cancelled = true
      stopCamera()
    }
  }, [cameraOpen, selectedCameraId])

  const loadCategorias = async () => {
    try {
      // Obtener categorías únicas del campo 'categoria' de la tabla producto
      const { data, error } = await supabase
        .from('producto')
        .select('categoria')

      if (error) throw error
      
      // Extraer categorías únicas y filtrar nulls
      const categoriasUnicas = [...new Set(data.map(p => p.categoria).filter(Boolean))]
      const categoriasFormateadas = categoriasUnicas.map((cat, index) => ({
        id: cat,
        nombre: cat
      }))
      
      setCategorias(categoriasFormateadas)
    } catch (error) {
      console.error('Error loading categorias:', error)
    }
  }

  const loadProductos = async () => {
    try {
      setLoading(true)
      
      // Cargar todos los productos
      let query = supabase
        .from('producto')
        .select('*')

      if (selectedCategoria !== 'todas') {
        query = query.eq('categoria', selectedCategoria)
      }

      const { data: productosData, error: productosError } = await query.order('nombre')

      if (productosError) throw productosError

      // Cargar promociones activas
      const { data: promociones } = await supabase
        .from('promocion_avanzada')
        .select(`
          *,
          promocion_detalle (
            id_producto,
            cantidad_requerida,
            cantidad_regalo,
            precio_especial
          )
        `)
        .eq('activa', true)
        .lte('fecha_inicio', new Date().toISOString().split('T')[0])
        .gte('fecha_fin', new Date().toISOString().split('T')[0])

      // Crear mapa de promociones por id_producto
      const promocionesMap = {}
      promociones?.forEach(promo => {
        if (promo.promocion_detalle && promo.promocion_detalle.length > 0) {
          promo.promocion_detalle.forEach(det => {
            promocionesMap[det.id_producto] = {
              tipo: promo.tipo,
              descuento_porcentaje: promo.descuento_porcentaje,
              monto_descuento: promo.monto_descuento,
              precio_especial: det.precio_especial,
              cantidad_requerida: det.cantidad_requerida,
              cantidad_regalo: det.cantidad_regalo
            }
          })
        }
      })

      // Combinar productos con promociones
      let productosConPromociones = productosData.map(producto => {
        const promo = promocionesMap[producto.id_producto]
        let precioConDescuento = null
        let descuentoPorcentaje = null

        if (promo) {
          if (promo.precio_especial) {
            precioConDescuento = parseFloat(promo.precio_especial).toFixed(2)
            descuentoPorcentaje = Math.round((1 - (parseFloat(promo.precio_especial) / producto.precio)) * 100)
          } else if (promo.descuento_porcentaje) {
            precioConDescuento = (producto.precio * (1 - promo.descuento_porcentaje / 100)).toFixed(2)
            descuentoPorcentaje = promo.descuento_porcentaje
          } else if (promo.monto_descuento) {
            precioConDescuento = Math.max(0, producto.precio - promo.monto_descuento).toFixed(2)
            descuentoPorcentaje = Math.round((promo.monto_descuento / producto.precio) * 100)
          }
        }
        
        return {
          ...producto,
          id: producto.id_producto, // Normalizar id
          precio_con_descuento: precioConDescuento,
          descuento_porcentaje: descuentoPorcentaje,
          en_promocion: !!promo
        }
      })

      // Filtrar solo promociones si está activado el toggle
      if (showPromociones) {
        productosConPromociones = productosConPromociones.filter(p => p.en_promocion)
      }

      setProductos(productosConPromociones)
    } catch (error) {
      console.error('Error loading productos:', error)
      toast.error('Error al cargar productos')
    } finally {
      setLoading(false)
    }
  }

  const filteredProductos = productos.filter(producto =>
    producto.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    producto.codigo?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleAddToCart = (producto) => {
    addItem({ ...producto, id: producto.id || producto.id_producto }, 1)
  }

  const processImage = async (preview) => {
    setImageSearch({ loading: true, preview, searchText: '', matches: [] })
    try {
      const result = await searchProductsByImage(preview)
      setImageSearch({
        loading: false,
        preview,
        searchText: result.search_text || 'Producto identificado',
        matches: result.matches || [],
      })
    } catch (error) {
      console.error('Error en búsqueda por imagen:', error)
      setImageSearch({ loading: false, preview, searchText: '', matches: [] })
      toast.error(error.message || 'No se pudo analizar la imagen')
    }
  }

  const handleImageFile = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Selecciona una imagen JPG, PNG o WEBP')
      return
    }
    if (file.size > 6 * 1024 * 1024) {
      toast.error('La imagen no debe superar los 6 MB')
      return
    }

    const reader = new FileReader()
    reader.onload = () => processImage(String(reader.result || ''))
    reader.readAsDataURL(file)
  }

  const captureCameraImage = () => {
    const video = cameraVideoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.error('Espera a que la cámara termine de cargar')
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const image = canvas.toDataURL('image/jpeg', 0.88)
    closeCamera()
    processImage(image)
  }

  const clearImageSearch = () => {
    setImageSearch({ loading: false, preview: '', searchText: '', matches: [] })
  }

  return (
    <Layout type="cliente">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Catálogo de Productos
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Encuentra todo lo que necesitas
          </p>
        </div>

        {/* Filtros y búsqueda */}
        <div className="card">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Búsqueda */}
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Buscar productos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input pl-10"
                />
              </div>
            </div>

            {/* Filtro por categoría */}
            <div>
              <select
                value={selectedCategoria}
                onChange={(e) => setSelectedCategoria(e.target.value)}
                className="input"
              >
                <option value="todas">Todas las categorías</option>
                {categorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleImageFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={imageSearch.loading}
              className="btn btn-secondary flex items-center gap-2"
            >
              {imageSearch.loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
              {imageSearch.loading ? 'Analizando imagen...' : 'Buscar por imagen'}
            </button>
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              disabled={imageSearch.loading}
              className="btn btn-primary flex items-center gap-2"
            >
              <Camera className="w-4 h-4" />
              Escanear / tomar foto
            </button>
            {imageSearch.preview && (
              <button
                type="button"
                onClick={clearImageSearch}
                className="text-sm text-gray-500 hover:text-red-500 flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Limpiar búsqueda visual
              </button>
            )}
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Sube una imagen o usa la cámara para encontrar coincidencias del catálogo.
            </span>
          </div>

          {/* Toggle promociones */}
          <div className="mt-4 flex items-center">
            <input
              type="checkbox"
              id="promociones"
              checked={showPromociones}
              onChange={(e) => setShowPromociones(e.target.checked)}
              className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
            />
            <label htmlFor="promociones" className="ml-2 text-sm text-gray-700 dark:text-gray-300 flex items-center">
              <Tag className="w-4 h-4 mr-1" />
              Solo mostrar promociones
            </label>
          </div>
        </div>

        {imageSearch.preview && (
          <section className="card border-blue-200 dark:border-blue-800">
            <div className="flex flex-col md:flex-row gap-5">
              <img
                src={imageSearch.preview}
                alt="Imagen usada para la búsqueda visual"
                className="w-full md:w-40 h-40 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
              />
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Resultados de búsqueda por imagen</h2>
                {imageSearch.loading ? (
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Identificando el producto y comparando el catálogo...
                  </p>
                ) : (
                  <>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                      Producto identificado: <strong className="text-gray-900 dark:text-white">{imageSearch.searchText || 'sin coincidencia'}</strong>
                    </p>
                    {imageSearch.matches.length === 0 ? (
                      <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">No encontramos coincidencias exactas. Prueba con una foto más clara o busca por nombre.</p>
                    ) : (
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {imageSearch.matches.map((producto) => (
                          <div key={producto.id_producto} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 flex gap-3">
                            {producto.imagen_url ? (
                              <img src={producto.imagen_url} alt={producto.nombre} className="w-20 h-20 object-cover rounded-lg" />
                            ) : (
                              <div className="w-20 h-20 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center"><Package className="w-8 h-8 text-gray-400" /></div>
                            )}
                            <div className="min-w-0 flex-1">
                              <h3 className="font-semibold text-sm text-gray-900 dark:text-white line-clamp-2">{producto.nombre}</h3>
                              <p className="text-xs text-gray-500 dark:text-gray-400">{producto.categoria || 'Sin categoría'}</p>
                              <p className="font-bold text-primary-600 mt-1">{formatCurrency(producto.precio)}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">Stock: {producto.stock ?? 0}</p>
                              <button
                                type="button"
                                onClick={() => handleAddToCart(producto)}
                                disabled={Number(producto.stock) <= 0}
                                className="mt-2 text-xs btn btn-primary py-1 px-2"
                              >
                                Agregar
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Grid de productos */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-lg mb-4"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : filteredProductos.length === 0 ? (
          <div className="card text-center py-12">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              No se encontraron productos
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              Intenta con otros términos de búsqueda o filtros
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProductos.map((producto) => (
              <div 
                key={producto.id}
                className="card hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                {/* Imagen del producto */}
                <div className="relative mb-4">
                  {producto.imagen_url ? (
                    <img 
                      src={producto.imagen_url} 
                      alt={producto.nombre}
                      className="w-full h-48 object-cover rounded-lg"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=600';
                      }}
                    />
                  ) : (
                    <div className="w-full h-48 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                      <Package className="w-16 h-16 text-gray-400" />
                    </div>
                  )}
                  
                  {/* Badge de promoción */}
                  {producto.en_promocion && (
                    <div className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                      -{producto.descuento_porcentaje}%
                    </div>
                  )}
                  
                  {/* Badge de stock bajo */}
                  {producto.stock < 10 && producto.stock > 0 && (
                    <div className="absolute top-2 left-2 bg-yellow-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                      ¡Últimas unidades!
                    </div>
                  )}
                  
                  {producto.stock === 0 && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold">Agotado</span>
                    </div>
                  )}
                </div>

                {/* Info del producto */}
                <div className="flex-1 flex flex-col">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                    {producto.nombre}
                  </h3>
                  
                  {producto.descripcion && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                      {producto.descripcion}
                    </p>
                  )}

                  {/* Precio */}
                  <div className="mt-auto">
                    {producto.en_promocion ? (
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xl font-bold text-green-600">
                          {formatCurrency(producto.precio_con_descuento)}
                        </span>
                        <span className="text-sm text-gray-500 line-through">
                          {formatCurrency(producto.precio)}
                        </span>
                      </div>
                    ) : (
                      <div className="text-xl font-bold text-primary-600 mb-3">
                        {formatCurrency(producto.precio)}
                      </div>
                    )}

                    {/* Botón agregar al carrito */}
                    <button
                      onClick={() => handleAddToCart(producto)}
                      disabled={producto.stock === 0}
                      className="btn btn-primary w-full flex items-center justify-center text-sm"
                    >
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Agregar al carrito
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-gray-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Buscar con cámara</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Enfoca un solo producto y toma la foto.</p>
              </div>
              <button type="button" onClick={closeCamera} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Cerrar cámara">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="mb-3">
              <label htmlFor="camera-device" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Cámara que deseas usar
              </label>
              <select
                id="camera-device"
                value={selectedCameraId}
                onChange={(event) => setSelectedCameraId(event.target.value)}
                disabled={cameraDevices.length === 0}
                className="input"
              >
                {cameraDevices.length === 0 ? (
                  <option value="">Buscando cámaras...</option>
                ) : (
                  cameraDevices.map((device, index) => (
                    <option key={device.deviceId || `camera-${index}`} value={device.deviceId}>
                      {device.label || `Cámara ${index + 1}`}
                    </option>
                  ))
                )}
              </select>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Si conectas otra webcam, cierra y vuelve a abrir esta ventana para actualizar la lista.
              </p>
            </div>
            <video ref={cameraVideoRef} autoPlay muted playsInline className="w-full aspect-video rounded-xl bg-black object-cover" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={closeCamera} className="btn btn-secondary">Cancelar</button>
              <button type="button" onClick={captureCameraImage} className="btn btn-primary flex items-center gap-2">
                <Camera className="w-4 h-4" /> Tomar foto y buscar
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

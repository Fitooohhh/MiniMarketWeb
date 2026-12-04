import { useEffect, useState } from 'react'
import { Package, Plus, Edit, Trash2, Search, Calendar, AlertTriangle, X } from 'lucide-react'
import Layout from '../../components/Layout'
import { supabase } from '../../lib/supabase'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import toast from 'react-hot-toast'

export default function Inventario() {
  const [inventario, setInventario] = useState([])
  const [productos, setProductos] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [deleteCandidate, setDeleteCandidate] = useState(null)
  const [formData, setFormData] = useState({
    id_producto: '',
    cantidad: '',
    fecha_ingreso: format(new Date(), 'yyyy-MM-dd'),
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Cargar inventario con información del producto
      const { data: inventarioData, error: invError } = await supabase
        .from('inventario')
        .select(`
          *,
          producto:id_producto (
            id_producto,
            codigo,
            nombre,
            categoria,
            precio,
            stock
          )
        `)
        .order('fecha_ingreso', { ascending: false })

      if (invError) throw invError

      // Cargar todos los productos para el selector
      const { data: productosData, error: prodError } = await supabase
        .from('producto')
        .select('*')
        .order('nombre')

      if (prodError) throw prodError

      setInventario(inventarioData || [])
      setProductos(productosData || [])
    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Error al cargar los datos')
    } finally {
      setLoading(false)
    }
  }

  const addStockDelta = (deltas, idProducto, delta) => {
    const id = Number(idProducto)
    deltas.set(id, (deltas.get(id) || 0) + delta)
  }

  const restoreStockChanges = async (changes) => {
    for (const change of changes) {
      const { error } = await supabase
        .from('producto')
        .update({ stock: change.stockAnterior })
        .eq('id_producto', change.id_producto)

      if (error) {
        console.error('Error al restaurar stock:', error)
      }
    }
  }

  const applyStockDeltas = async (deltas) => {
    const changes = []

    try {
      for (const [idProducto, delta] of deltas.entries()) {
        if (delta === 0) continue

        const { data: productoActual, error: productoError } = await supabase
          .from('producto')
          .select('stock')
          .eq('id_producto', idProducto)
          .single()

        if (productoError) throw productoError

        const stockAnterior = Number(productoActual.stock || 0)
        const stockNuevo = stockAnterior + delta

        if (stockNuevo < 0) {
          throw new Error('El stock no puede quedar negativo')
        }

        const { error: updateError } = await supabase
          .from('producto')
          .update({ stock: stockNuevo })
          .eq('id_producto', idProducto)

        if (updateError) throw updateError

        changes.push({
          id_producto: idProducto,
          stockAnterior,
        })
      }

      return changes
    } catch (error) {
      await restoreStockChanges(changes)
      throw error
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const idProducto = Number(formData.id_producto)
      const cantidad = Number(formData.cantidad)

      if (!Number.isInteger(idProducto) || !Number.isInteger(cantidad) || cantidad <= 0) {
        throw new Error('Selecciona un producto e ingresa una cantidad válida')
      }

      const stockDeltas = new Map()

      if (editingItem) {
        // El inventario se comporta como un movimiento: aplicar únicamente la diferencia.
        addStockDelta(stockDeltas, editingItem.id_producto, -Number(editingItem.cantidad))
        addStockDelta(stockDeltas, idProducto, cantidad)
      } else {
        // Una entrada nueva incrementa el stock del producto.
        addStockDelta(stockDeltas, idProducto, cantidad)
      }

      const stockChanges = await applyStockDeltas(stockDeltas)

      try {
        if (editingItem) {
          const { error } = await supabase
            .from('inventario')
            .update({
              id_producto: idProducto,
              cantidad,
              fecha_ingreso: formData.fecha_ingreso,
            })
            .eq('id_inventario', editingItem.id_inventario)

          if (error) throw error
          toast.success('Registro de inventario actualizado exitosamente')
        } else {
          const { error } = await supabase
            .from('inventario')
            .insert([{
              id_producto: idProducto,
              cantidad,
              fecha_ingreso: formData.fecha_ingreso,
            }])

          if (error) throw error
          toast.success('Registro de inventario creado exitosamente')
        }
      } catch (error) {
        await restoreStockChanges(stockChanges)
        throw error
      }

      setShowModal(false)
      setEditingItem(null)
      setFormData({
        id_producto: '',
        cantidad: '',
        fecha_ingreso: format(new Date(), 'yyyy-MM-dd'),
      })
      loadData()
    } catch (error) {
      console.error('Error saving:', error)
      toast.error('Error al guardar: ' + error.message)
    }
  }

  const handleEdit = (item) => {
    setEditingItem(item)
    setFormData({
      id_producto: item.id_producto.toString(),
      cantidad: item.cantidad.toString(),
      fecha_ingreso: item.fecha_ingreso,
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    try {
      const item = inventario.find((registro) => registro.id_inventario === id)
      if (!item) throw new Error('No se encontró el registro de inventario')

      const stockDeltas = new Map()
      addStockDelta(stockDeltas, item.id_producto, -Number(item.cantidad))
      const stockChanges = await applyStockDeltas(stockDeltas)

      try {
        const { error } = await supabase
          .from('inventario')
          .delete()
          .eq('id_inventario', id)

        if (error) throw error
        toast.success('Registro eliminado exitosamente')
      } catch (error) {
        await restoreStockChanges(stockChanges)
        throw error
      }
      loadData()
    } catch (error) {
      console.error('Error deleting:', error)
      toast.error('Error al eliminar: ' + error.message)
    }
  }

  const filteredInventario = inventario.filter((item) => {
    const searchLower = searchTerm.toLowerCase()
    return (
      item.producto?.nombre?.toLowerCase().includes(searchLower) ||
      item.producto?.codigo?.toLowerCase().includes(searchLower) ||
      item.producto?.categoria?.toLowerCase().includes(searchLower)
    )
  })

  return (
    <Layout type="empleado">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Gestión de Inventario
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Administra los registros de entrada de productos
            </p>
          </div>
          <button
            onClick={() => {
              setEditingItem(null)
              setFormData({
                id_producto: '',
                cantidad: '',
                fecha_ingreso: format(new Date(), 'yyyy-MM-dd'),
              })
              setShowModal(true)
            }}
            className="btn-primary flex items-center"
          >
            <Plus className="w-5 h-5 mr-2" />
            Nuevo Registro
          </button>
        </div>

        {/* Buscador */}
        <div className="card">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar por nombre, código o categoría..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>
        </div>

        {/* Tabla de inventario */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
              <p className="text-gray-600 dark:text-gray-400 mt-4">Cargando...</p>
            </div>
          ) : filteredInventario.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">
                {searchTerm ? 'No se encontraron registros' : 'No hay registros de inventario'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Producto
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Código
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Categoría
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Cantidad
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Stock Actual
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Fecha Ingreso
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredInventario.map((item) => (
                    <tr key={item.id_inventario} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {item.producto?.nombre || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {item.producto?.codigo || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                          {item.producto?.categoria || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900 dark:text-white">
                          {item.cantidad}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {item.producto?.stock || 0}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          {format(new Date(item.fecha_ingreso), 'dd/MM/yyyy', { locale: es })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEdit(item)}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 mr-3"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setDeleteCandidate(item)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                          title="Eliminar registro"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              {editingItem ? 'Editar Registro' : 'Nuevo Registro'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Producto *
                </label>
                <select
                  value={formData.id_producto}
                  onChange={(e) => setFormData({ ...formData, id_producto: e.target.value })}
                  className="input w-full"
                  required
                >
                  <option value="">Seleccionar producto</option>
                  {productos.map((prod) => (
                    <option key={prod.id_producto} value={prod.id_producto}>
                      {prod.nombre} - {prod.codigo}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Cantidad *
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.cantidad}
                  onChange={(e) => setFormData({ ...formData, cantidad: e.target.value })}
                  className="input w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Fecha de Ingreso *
                </label>
                <input
                  type="date"
                  value={formData.fecha_ingreso}
                  onChange={(e) => setFormData({ ...formData, fecha_ingreso: e.target.value })}
                  className="input w-full"
                  required
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingItem(null)
                  }}
                  className="btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary flex-1">
                  {editingItem ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteCandidate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-start justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-full bg-red-100 dark:bg-red-900/30">
                  <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    Confirmar eliminación
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Esta acción no se puede deshacer.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                className="p-1 rounded-md text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                aria-label="Cerrar confirmación"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-gray-700 dark:text-gray-300">
                ¿Deseas eliminar el registro de entrada de{' '}
                <span className="font-semibold text-gray-900 dark:text-white">
                  {deleteCandidate.producto?.nombre || 'este producto'}
                </span>{' '}
                con cantidad{' '}
                <span className="font-semibold text-gray-900 dark:text-white">
                  {deleteCandidate.cantidad}
                </span>?
              </p>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setDeleteCandidate(null)}
                  className="btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = deleteCandidate.id_inventario
                    setDeleteCandidate(null)
                    handleDelete(id)
                  }}
                  className="flex-1 rounded-md bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700"
                >
                  Eliminar registro
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

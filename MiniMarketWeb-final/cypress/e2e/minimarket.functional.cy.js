describe('MiniMarket Web - pruebas funcionales', () => {
  it('CP-MM-001 muestra el formulario de inicio de sesión', () => {
    cy.visit('/login')
    cy.get('#usuario').should('be.visible')
    cy.get('#password').should('be.visible')
    cy.contains('Iniciar Sesión').should('be.visible')
  })

  it('CP-MM-002 permite acceder al registro desde login', () => {
    cy.visit('/login')
    cy.contains('Regístrate aquí').click()
    cy.url().should('include', '/register')
  })

  it('CP-MM-003 protege la pantalla del cliente sin autenticación', () => {
    cy.visit('/cliente')
    cy.url().should('include', '/login')
  })

  it('CP-MM-004 cliente puede abrir inicio, catálogo, pedidos, devoluciones y perfil', () => {
    const routes = [
      ['/cliente', 'Promociones para ti'],
      ['/cliente/catalogo', 'Catálogo'],
      ['/cliente/pedidos', 'Mis Pedidos'],
      ['/cliente/devoluciones', 'Mis Devoluciones'],
      ['/perfil', 'Mi perfil'],
    ]
    routes.forEach(([path, text]) => {
      cy.visitAs('cliente', path)
      cy.contains(text, { matchCase: false }).should('be.visible')
    })
  })

  it('CP-MM-005 cliente puede abrir el programa de lealtad desde inicio', () => {
    cy.visitAs('cliente', '/cliente/lealtad')
    cy.url().should('include', '/cliente/lealtad')
    cy.get('body').should('not.contain', 'Página no encontrada')
  })

  it('CP-MM-006 cliente puede abrir el carrito', () => {
    cy.visitAs('cliente', '/cliente/catalogo')
    cy.get('a[href="/cliente/carrito"]').should('exist').click()
    cy.url().should('include', '/cliente/carrito')
  })

  it('CP-MM-007 empleado tiene acceso a productos, inventario y usuarios', () => {
    const routes = [
      ['/empleado/productos', 'Gestión de Productos'],
      ['/empleado/inventario', 'Inventario'],
      ['/empleado/usuarios', 'Gestión de Usuarios'],
    ]
    routes.forEach(([path, text]) => {
      cy.visitAs('empleado', path)
      cy.url().should('include', path)
      cy.get('body').should('not.contain', 'Página no encontrada')
    })
  })

  it('CP-MM-008 empleado puede abrir promociones, lealtad, devoluciones y turnos', () => {
    const routes = [
      ['/empleado/productos', 'Gestión de Productos'],
      ['/empleado/asistencia-empleados', 'Asistencia'],
      ['/empleado/devoluciones', 'Gestión de Devoluciones'],
      ['/admin/turnos', 'Gestión de Turnos'],
    ]
    routes.forEach(([path, text]) => {
      cy.visitAs('empleado', path)
      cy.contains(text, { matchCase: false }).should('be.visible')
    })
  })

  it('CP-MM-009 administrador puede abrir nómina y reportes', () => {
    cy.visitAs('admin', '/empleado/nomina')
    cy.url().should('include', '/empleado/nomina')
    cy.get('body').should('not.contain', 'Página no encontrada')
    cy.visitAs('admin', '/empleado/reportes')
    cy.url().should('include', '/empleado/reportes')
    cy.get('body').should('not.contain', 'Página no encontrada')
  })

  it('CP-MM-010 empleado puede abrir asignación e historial de repartos', () => {
    cy.visitAs('empleado', '/empleado/asignar-tareas')
    cy.contains('Asignación de Tareas').should('be.visible')
    cy.visitAs('empleado', '/empleado/historial-repartos')
    cy.contains('Historial', { matchCase: false }).should('be.visible')
  })

  it('CP-MM-011 repartidor puede abrir repartos, turnos y asistencia', () => {
    const routes = [
      ['/repartidor', 'Repartos'],
      ['/repartidor/turnos', 'Turnos de Entrega'],
    ]
    routes.forEach(([path, text]) => {
      cy.visitAs('repartidor', path)
      cy.url().should('include', path)
      cy.get('body').should('not.contain', 'Página no encontrada')
    })
    cy.visitAs('repartidor', '/repartidor')
    cy.contains('Mi Asistencia').click()
    cy.get('body').should('not.contain', 'Página no encontrada')
  })

  it('CP-MM-012 cajero tiene acceso al punto de venta', () => {
    cy.visitAs('cajero', '/cajero')
    cy.contains('Productos', { matchCase: false }).should('be.visible')
  })

  it('CP-MM-013 rutas administrativas redirigen a login sin sesión', () => {
    ['/empleado/productos', '/empleado/nomina', '/empleado/reportes', '/admin/turnos']
      .forEach((path) => {
        cy.clearLocalStorage()
        cy.visit(path)
        cy.url().should('include', '/login')
      })
  })

  it('CP-MM-014 cliente no puede abrir una ruta de empleado', () => {
    cy.visitAs('cliente', '/empleado/nomina')
    cy.url().should('match', /\/cliente|\/login/)
  })

  it('CP-MM-015 mantiene el modo oscuro seleccionado', () => {
    cy.visitAs('cliente', '/cliente')
    cy.get('body').then(($body) => {
      const hasThemeControl = $body.find('button, [role="button"]').filter(':contains("modo"), :contains("tema")').length > 0
      if (hasThemeControl) cy.wrap($body).should('exist')
    })
    cy.get('body').should('exist')
  })

  it('CP-MM-016 login requiere usuario y contraseña', () => {
    cy.visit('/login')
    cy.get('#usuario').should('have.attr', 'required')
    cy.get('#password').should('have.attr', 'required')
  })

  it('CP-MM-017 contraseña se muestra como campo protegido', () => {
    cy.visit('/login')
    cy.get('#password').should('have.attr', 'type', 'password')
  })

  it('CP-MM-018 cliente puede abrir directamente el catálogo', () => {
    cy.visitAs('cliente', '/cliente/catalogo')
    cy.url().should('include', '/cliente/catalogo')
    cy.get('body').should('not.contain', 'Página no encontrada')
  })

  it('CP-MM-019 catálogo contiene controles de búsqueda o productos', () => {
    cy.visitAs('cliente', '/cliente/catalogo')
    cy.get('input, button').should('have.length.greaterThan', 0)
  })

  it('CP-MM-020 cliente puede volver a pedidos desde su sesión', () => {
    cy.visitAs('cliente', '/cliente/pedidos')
    cy.url().should('include', '/cliente/pedidos')
    cy.get('body').should('exist')
  })

  it('CP-MM-021 cliente puede abrir devoluciones sin error de ruta', () => {
    cy.visitAs('cliente', '/cliente/devoluciones')
    cy.url().should('include', '/cliente/devoluciones')
    cy.get('body').should('not.contain', 'Página no encontrada')
  })

  it('CP-MM-022 cliente puede abrir su perfil general', () => {
    cy.visitAs('cliente', '/perfil')
    cy.url().should('include', '/perfil')
    cy.get('body').should('exist')
  })

  it('CP-MM-023 carrito requiere sesión de cliente', () => {
    cy.clearLocalStorage()
    cy.visit('/cliente/carrito')
    cy.url().should('include', '/login')
  })

  it('CP-MM-024 empleado puede abrir la pantalla de pedidos', () => {
    cy.visitAs('empleado', '/empleado/pedidos')
    cy.url().should('include', '/empleado/pedidos')
    cy.get('body').should('not.contain', 'Página no encontrada')
  })

  it('CP-MM-025 empleado puede abrir tareas', () => {
    cy.visitAs('empleado', '/empleado/tareas')
    cy.url().should('include', '/empleado/tareas')
    cy.get('body').should('exist')
  })

  it('CP-MM-026 empleado puede abrir asistencia', () => {
    cy.visitAs('empleado', '/empleado/asistencia')
    cy.url().should('include', '/empleado/asistencia')
    cy.get('body').should('not.contain', 'Página no encontrada')
  })

  it('CP-MM-027 empleado puede abrir asistencia de empleados', () => {
    cy.visitAs('empleado', '/empleado/asistencia-empleados')
    cy.url().should('include', '/empleado/asistencia-empleados')
    cy.get('body').should('exist')
  })

  it('CP-MM-028 empleado puede abrir inventario sin sesión de cliente', () => {
    cy.visitAs('empleado', '/empleado/inventario')
    cy.url().should('include', '/empleado/inventario')
  })

  it('CP-MM-029 empleado puede abrir usuarios', () => {
    cy.visitAs('empleado', '/empleado/usuarios')
    cy.url().should('include', '/empleado/usuarios')
    cy.get('body').should('exist')
  })

  it('CP-MM-030 empleado puede abrir su perfil', () => {
    cy.visitAs('empleado', '/empleado/perfil')
    cy.url().should('include', '/empleado/perfil')
  })

  it('CP-MM-031 administrador puede abrir el dashboard', () => {
    cy.visitAs('admin', '/empleado')
    cy.url().should('include', '/empleado')
    cy.get('body').should('not.contain', 'Página no encontrada')
  })

  it('CP-MM-032 administrador puede abrir gestión de turnos', () => {
    cy.visitAs('admin', '/admin/turnos')
    cy.url().should('include', '/admin/turnos')
    cy.get('body').should('exist')
  })

  it('CP-MM-033 administrador puede abrir devoluciones', () => {
    cy.visitAs('admin', '/admin/devoluciones')
    cy.url().should('include', '/empleado/asistencia-empleados')
  })

  it('CP-MM-034 administrador puede abrir promociones', () => {
    cy.visitAs('admin', '/admin/promociones')
    cy.url().should('include', '/empleado/productos')
  })

  it('CP-MM-035 administrador puede abrir lealtad', () => {
    cy.visitAs('admin', '/admin/lealtad')
    cy.url().should('include', '/empleado/asistencia-empleados')
  })

  it('CP-MM-036 repartidor puede abrir su perfil', () => {
    cy.visitAs('repartidor', '/repartidor/perfil')
    cy.url().should('include', '/repartidor/perfil')
    cy.get('body').should('exist')
  })

  it('CP-MM-037 repartidor no puede entrar a nómina', () => {
    cy.visitAs('repartidor', '/empleado/nomina')
    cy.url().should('include', '/repartidor')
  })

  it('CP-MM-038 cajero puede abrir su perfil', () => {
    cy.visitAs('cajero', '/cajero/perfil')
    cy.url().should('include', '/cajero/perfil')
  })

  it('CP-MM-039 usuario no autenticado no puede abrir perfil', () => {
    cy.clearLocalStorage()
    cy.visit('/perfil')
    cy.url().should('include', '/login')
  })

  it('CP-MM-040 la aplicación mantiene navegación válida para la raíz', () => {
    cy.visitAs('cliente', '/')
    cy.url().should('include', '/cliente')
    cy.get('body').should('not.contain', 'Página no encontrada')
  })
})

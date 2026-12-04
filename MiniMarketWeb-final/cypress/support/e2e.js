beforeEach(() => {
  cy.clearCookies()
  cy.clearLocalStorage()
})

Cypress.Commands.add('authenticateAs', (role = 'cliente') => {
  const id = { cliente: 101, empleado: 201, admin: 202, repartidor: 301, cajero: 401 }[role] || 101
  const profile = {
    id_usuario: id,
    id_cliente: role === 'cliente' ? id : undefined,
    id_empleado: role !== 'cliente' ? id : undefined,
    usuario: `qa_${role}`,
    nombre: `Usuario QA ${role}`,
    rol: role,
  }
  const user = { ...profile, profile }
  cy.window().then((win) => {
    win.localStorage.setItem('auth-storage', JSON.stringify({
      state: { user, profile },
      version: 0,
    }))
  })
})

Cypress.Commands.add('visitAs', (role, path) => {
  cy.authenticateAs(role)
  cy.visit(path)
})

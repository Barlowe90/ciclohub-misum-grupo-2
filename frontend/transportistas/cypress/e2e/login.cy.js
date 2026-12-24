describe('SCRUM-189 - Inicio de sesión de transportistas', () => {
  const EMAIL = 'adri@ciclohub.com';
  const PASSWORD = 'secreta123';

  it('permite iniciar sesión con credenciales correctas', () => {
    cy.visit('/auth/login');

    cy.get('input[name="email"]').type(EMAIL);
    cy.get('input[name="password"]').type(PASSWORD);

    cy.contains('button', 'Entrar').click();

    cy.location('pathname').should('eq', '/panel');

    cy.getCookie('transportistas.sid').should('exist');

    cy.contains('Hola,').should('be.visible');
  });

  it('muestra un error cuando las credenciales son incorrectas', () => {
    cy.visit('/auth/login');

    cy.get('input[name="email"]').type(EMAIL);
    cy.get('input[name="password"]').type('incorrecta');

    cy.contains('button', 'Entrar').click();

    cy.location('pathname').should('eq', '/auth/login');

    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain.text', 'Email o contraseña incorrectos.');

    cy.getCookie('transportistas.sid').should('not.exist');
  });

  it('impide acceder al panel sin una sesión activa', () => {
    cy.visit('/panel');

    cy.location('pathname').should('eq', '/auth/login');

    cy.get('input[name="email"]').should('be.visible');

    cy.getCookie('transportistas.sid').should('not.exist');
  });
});

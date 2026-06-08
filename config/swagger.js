const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Restaurant Booking API',
      version: '1.0.0',
      description:
        'REST API for restaurant discovery, table reservations, user authentication, and admin dashboard management.',
      contact: { name: 'API Support' },
    },
    servers: [
      {
        url: process.env.API_URL || 'http://localhost:5000',
        description: 'Development server',
      },
    ],
    tags: [
      { name: 'Health', description: 'Service health' },
      { name: 'Auth', description: 'Registration and authentication' },
      { name: 'Restaurants', description: 'Public restaurant listings' },
      { name: 'Bookings', description: 'Reservations' },
      { name: 'Admin', description: 'Admin dashboard (admin role required)' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT from login response, or use cookie auth below',
        },
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'token',
          description: 'HTTP-only cookie set on login',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
          },
        },
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string' },
            role: { type: 'string', enum: ['user', 'admin'] },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        OpeningHours: {
          type: 'object',
          properties: {
            day: {
              type: 'string',
              enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
            },
            open: { type: 'string', example: '11:00' },
            close: { type: 'string', example: '22:00' },
            closed: { type: 'boolean', default: false },
          },
        },
        Restaurant: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string' },
            cuisine: { type: 'string' },
            address: { type: 'string' },
            city: { type: 'string' },
            phone: { type: 'string' },
            imageUrl: { type: 'string' },
            capacityPerSlot: { type: 'integer' },
            slotDurationMinutes: { type: 'integer' },
            openingHours: { type: 'array', items: { $ref: '#/components/schemas/OpeningHours' } },
            isActive: { type: 'boolean' },
          },
        },
        Booking: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            restaurant: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/Restaurant' }] },
            user: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
            guestName: { type: 'string' },
            guestEmail: { type: 'string', format: 'email' },
            guestPhone: { type: 'string' },
            date: { type: 'string', format: 'date' },
            time: { type: 'string', example: '19:00' },
            partySize: { type: 'integer', minimum: 1, maximum: 50 },
            specialRequests: { type: 'string' },
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'cancelled', 'completed'],
            },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        RegisterInput: {
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 6 },
            phone: { type: 'string' },
          },
        },
        LoginInput: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' },
          },
        },
        CreateBookingInput: {
          type: 'object',
          required: ['restaurantId', 'date', 'time', 'partySize'],
          properties: {
            restaurantId: { type: 'string' },
            guestName: { type: 'string' },
            guestEmail: { type: 'string', format: 'email' },
            guestPhone: { type: 'string' },
            date: { type: 'string', format: 'date', example: '2026-06-15' },
            time: { type: 'string', example: '19:00' },
            partySize: { type: 'integer', example: 4 },
            specialRequests: { type: 'string' },
          },
        },
        UpdateBookingStatusInput: {
          type: 'object',
          required: ['status'],
          properties: {
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'cancelled', 'completed'],
            },
          },
        },
        DashboardStats: {
          type: 'object',
          properties: {
            restaurants: {
              type: 'object',
              properties: {
                total: { type: 'integer' },
                active: { type: 'integer' },
              },
            },
            users: {
              type: 'object',
              properties: { total: { type: 'integer' } },
            },
            bookings: {
              type: 'object',
              properties: {
                total: { type: 'integer' },
                today: { type: 'integer' },
                pending: { type: 'integer' },
                confirmed: { type: 'integer' },
                cancelled: { type: 'integer' },
                coversToday: { type: 'integer' },
                byStatus: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      status: { type: 'string' },
                      count: { type: 'integer' },
                    },
                  },
                },
              },
            },
            recentBookings: {
              type: 'array',
              items: { $ref: '#/components/schemas/Booking' },
            },
          },
        },
      },
    },
    paths: {
      '/api/health': {
        get: {
          tags: ['Health'],
          summary: 'Health check',
          responses: {
            200: {
              description: 'API is running',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new user',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } },
            },
          },
          responses: {
            201: { description: 'User registered and logged in' },
            409: { description: 'Email already exists', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Log in',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } },
            },
          },
          responses: {
            200: { description: 'Returns user and sets token cookie' },
            401: { description: 'Invalid credentials' },
          },
        },
      },
      '/api/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Log out',
          responses: { 200: { description: 'Cookie cleared' } },
        },
      },
      '/api/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Get current user profile',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          responses: {
            200: { description: 'Current user' },
            401: { description: 'Not authenticated' },
          },
        },
        patch: {
          tags: ['Auth'],
          summary: 'Update profile',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    phone: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Updated user' } },
        },
      },
      '/api/auth/me/password': {
        patch: {
          tags: ['Auth'],
          summary: 'Change password',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['currentPassword', 'newPassword'],
                  properties: {
                    currentPassword: { type: 'string' },
                    newPassword: { type: 'string', minLength: 6 },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Password updated' } },
        },
      },
      '/api/restaurants': {
        get: {
          tags: ['Restaurants'],
          summary: 'List active restaurants',
          parameters: [
            { name: 'city', in: 'query', schema: { type: 'string' } },
            { name: 'cuisine', in: 'query', schema: { type: 'string' } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            200: {
              description: 'Restaurant list',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      count: { type: 'integer' },
                      data: { type: 'array', items: { $ref: '#/components/schemas/Restaurant' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/restaurants/{id}': {
        get: {
          tags: ['Restaurants'],
          summary: 'Get restaurant by ID',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Restaurant details' },
            404: { description: 'Not found' },
          },
        },
      },
      '/api/restaurants/{restaurantId}/availability': {
        get: {
          tags: ['Restaurants'],
          summary: 'Check slot availability',
          parameters: [
            { name: 'restaurantId', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'date', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
            { name: 'time', in: 'query', required: true, schema: { type: 'string', example: '19:00' } },
          ],
          responses: { 200: { description: 'Available covers for slot' } },
        },
      },
      '/api/restaurants/{restaurantId}/bookings': {
        get: {
          tags: ['Restaurants'],
          summary: 'List bookings for a restaurant (admin)',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [
            { name: 'restaurantId', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'Bookings list' }, 403: { description: 'Admin only' } },
        },
      },
      '/api/bookings': {
        post: {
          tags: ['Bookings'],
          summary: 'Create a reservation',
          description: 'Guest or authenticated. Logged-in users auto-link to account.',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/CreateBookingInput' } },
            },
          },
          responses: { 201: { description: 'Booking created' }, 400: { description: 'Validation or no availability' } },
        },
        get: {
          tags: ['Bookings'],
          summary: 'List bookings by email',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [
            { name: 'email', in: 'query', schema: { type: 'string' }, description: 'Admin can query any email' },
          ],
          responses: { 200: { description: 'Bookings list' } },
        },
      },
      '/api/bookings/me': {
        get: {
          tags: ['Bookings'],
          summary: 'Get my bookings',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          responses: { 200: { description: 'Current user bookings' } },
        },
      },
      '/api/bookings/{id}': {
        get: {
          tags: ['Bookings'],
          summary: 'Get booking by ID',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Booking details' }, 403: { description: 'Not your booking' } },
        },
        delete: {
          tags: ['Bookings'],
          summary: 'Cancel booking',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Booking cancelled' } },
        },
      },
      '/api/admin/dashboard/stats': {
        get: {
          tags: ['Admin'],
          summary: 'Dashboard statistics',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          responses: {
            200: {
              description: 'Stats overview',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: { $ref: '#/components/schemas/DashboardStats' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/admin/bookings': {
        get: {
          tags: ['Admin'],
          summary: 'List all bookings (paginated)',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'restaurantId', in: 'query', schema: { type: 'string' } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'Paginated bookings' } },
        },
      },
      '/api/admin/bookings/{id}': {
        get: {
          tags: ['Admin'],
          summary: 'Get booking (admin)',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Booking details' } },
        },
        delete: {
          tags: ['Admin'],
          summary: 'Permanently delete booking',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Deleted' } },
        },
      },
      '/api/admin/bookings/{id}/status': {
        patch: {
          tags: ['Admin'],
          summary: 'Update booking status',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/UpdateBookingStatusInput' } },
            },
          },
          responses: { 200: { description: 'Status updated' } },
        },
      },
      '/api/admin/restaurants': {
        get: {
          tags: ['Admin'],
          summary: 'List all restaurants',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [
            { name: 'includeInactive', in: 'query', schema: { type: 'boolean' } },
          ],
          responses: { 200: { description: 'Restaurant list' } },
        },
        post: {
          tags: ['Admin'],
          summary: 'Create restaurant',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          requestBody: {
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Restaurant' } },
            },
          },
          responses: { 201: { description: 'Created' } },
        },
      },
      '/api/admin/restaurants/{id}': {
        get: {
          tags: ['Admin'],
          summary: 'Get restaurant (includes inactive)',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Restaurant' } },
        },
        patch: {
          tags: ['Admin'],
          summary: 'Update restaurant',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Restaurant' } },
            },
          },
          responses: { 200: { description: 'Updated' } },
        },
        delete: {
          tags: ['Admin'],
          summary: 'Deactivate restaurant',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Deactivated' } },
        },
      },
      '/api/admin/users': {
        get: {
          tags: ['Admin'],
          summary: 'List users',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer' } },
            { name: 'limit', in: 'query', schema: { type: 'integer' } },
            { name: 'role', in: 'query', schema: { type: 'string', enum: ['user', 'admin'] } },
          ],
          responses: { 200: { description: 'User list' } },
        },
      },
      '/api/admin/users/{id}': {
        get: {
          tags: ['Admin'],
          summary: 'Get user',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'User' } },
        },
        patch: {
          tags: ['Admin'],
          summary: 'Update user (role, active status)',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    phone: { type: 'string' },
                    role: { type: 'string', enum: ['user', 'admin'] },
                    isActive: { type: 'boolean' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Updated' } },
        },
        delete: {
          tags: ['Admin'],
          summary: 'Deactivate user',
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Deactivated' } },
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;

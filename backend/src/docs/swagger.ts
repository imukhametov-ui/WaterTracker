export const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "WaterTracker API",
    version: "1.0.0",
    description:
      "REST API for tracking daily water consumption. Authentication uses an HttpOnly JWT cookie. State-changing requests require an Origin header matching CLIENT_URL.",
  },
  servers: [
    {
      url: "/",
      description: "Current API server",
    },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "watertracker_token",
        description:
          "JWT stored in an HttpOnly cookie after successful login.",
      },
    },
    schemas: {
      RegisterRequest: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name: {
            type: "string",
            minLength: 2,
            maxLength: 100,
            example: "Test User",
          },
          email: {
            type: "string",
            format: "email",
            example: "testuser@example.com",
          },
          password: {
            type: "string",
            minLength: 8,
            maxLength: 64,
            description: "Maximum 72 UTF-8 bytes (bcrypt limit)",
            format: "password",
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string", format: "password" },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          gender: { type: "string", nullable: true, enum: ["male", "female", null] },
          weight: { type: "number", nullable: true },
          activity: { type: "string", nullable: true, description: "Activity hours stored as a string" },
          avatarUrl: { type: "string", format: "uri", nullable: true },
          dailyNorm: { type: "integer", minimum: 1, maximum: 15000, default: 2000 },
          updatedAt: { type: "string", format: "date-time" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      "UpdateProfileRequest": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string",
            "minLength": 2,
            "maxLength": 100
          },
          "email": {
            "type": "string",
            "format": "email"
          },
          "gender": {
            "type": "string",
            "enum": [
              "male",
              "female"
            ]
          }
        },
        "additionalProperties": false,
        "minProperties": 1
      },
      "ChangePasswordRequest": {
        "type": "object",
        "properties": {
          "currentPassword": {
            "type": "string",
            "format": "password",
            "minLength": 1
          },
          "newPassword": {
            "type": "string",
            "format": "password",
            "minLength": 8,
            "maxLength": 64,
            "description": "Maximum 72 UTF-8 bytes"
          },
          "confirmPassword": {
            "type": "string",
            "format": "password",
            "description": "Must match newPassword"
          }
        },
        "required": [
          "currentPassword",
          "newPassword",
          "confirmPassword"
        ],
        "additionalProperties": false
      },
      "UpdateDailyNormRequest": {
        "type": "object",
        "properties": {
          "dailyNorm": {
            "type": "integer",
            "minimum": 1,
            "maximum": 15000,
            "example": 2000
          },
          "gender": {
            "type": "string",
            "enum": [
              "male",
              "female"
            ]
          },
          "weight": {
            "type": "number",
            "minimum": 0,
            "exclusiveMinimum": true,
            "example": 75
          },
          "activity": {
            "type": "number",
            "minimum": 0,
            "maximum": 24,
            "example": 1
          }
        },
        "required": [
          "dailyNorm"
        ],
        "additionalProperties": false
      },
      "AvatarRequest": {
        "type": "object",
        "properties": {
          "avatar": {
            "type": "string",
            "format": "binary",
            "description": "JPEG, PNG or WebP; maximum 5 MB"
          }
        },
        "required": [
          "avatar"
        ]
      },
      WaterRecord: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          userId: { type: "string", format: "uuid" },
          amount: {
            type: "integer",
            minimum: 1,
            maximum: 5000,
            example: 250,
            description: "Amount of water in milliliters",
          },
          createdAt: { type: "string", format: "date-time" },
          consumedAt: { type: "string", format: "date-time" },
        },
      },
      WaterRecordRequest: {
        type: "object",
        required: ["amount"],
        additionalProperties: false,
        properties: {
          amount: {
            type: "integer",
            minimum: 1,
            maximum: 5000,
            example: 250,
          },
          consumedAt: {
            type: "string",
            format: "date-time",
            description: "ISO 8601 with timezone; cannot be in the future. Defaults to current time.",
          },
        },
      },
      UpdateWaterRecordRequest: {
        type: "object",
        additionalProperties: false,
        minProperties: 1,
        properties: {
          amount: {
            type: "integer",
            minimum: 1,
            maximum: 5000,
            example: 350,
          },
          consumedAt: {
            type: "string",
            format: "date-time",
            description: "ISO 8601 with timezone; cannot be in the future.",
          },
        },
      },
    },
  },

  paths: {
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Check API health",
        responses: { "200": { description: "API is healthy" } },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a new user",
        description:
          "Requires an Origin header matching CLIENT_URL. Registration does not automatically log in the user.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegisterRequest",
              },
            },
          },
        },
        responses: {
          "201": { description: "User registered successfully" },
          "400": { description: "Invalid registration data" },
          "403": { description: "Forbidden origin" },
          "409": { description: "Email already registered" },
          "500": { description: "Internal server error" },
        },
      },
    },

    "/api/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Log in and set JWT cookie",
        description:
          "Requires an Origin header matching CLIENT_URL. On success, sets the HttpOnly watertracker_token cookie. The JWT is not returned in the JSON response.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LoginRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Login successful; authentication cookie set",
            headers: {
              "Set-Cookie": {
                description:
                  "HttpOnly watertracker_token cookie containing the JWT",
                schema: { type: "string" },
              },
            },
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: {
                      type: "string",
                      example: "Login successful",
                    },
                    user: {
                      $ref: "#/components/schemas/User",
                    },
                  },
                },
              },
            },
          },
          "400": { description: "Invalid login data" },
          "401": { description: "Invalid email or password" },
          "403": { description: "Forbidden origin" },
          "500": { description: "Internal server error" },
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Authentication"],
        summary: "Log out and clear authentication cookie",
        description:
          "Requires an Origin header matching CLIENT_URL. Clears the authentication cookie from the browser.",
        responses: {
          "200": {
            description: "Logout successful",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: {
                      type: "string",
                      example: "Logout successful",
                    },
                  },
                },
              },
            },
          },
          "403": { description: "Forbidden origin" },
          "500": { description: "Internal server error" },
        },
      },
    },

    "/api/auth/me": {
      get: {
        tags: ["Authentication"],
        summary: "Get current authenticated user",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": {
            description: "Current user",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    user: {
                      $ref: "#/components/schemas/User",
                    },
                  },
                },
              },
            },
          },
          "401": { description: "Unauthorized" },
          "500": { description: "Internal server error" },
        },
      },
    },

    "/api/users/profile": {
      "get": {
        "tags": [
          "Users"
        ],
        "summary": "Get user profile",
        "description": "Returns the authenticated user profile.",
        "security": [
          {
            "cookieAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "Get user profile",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "user": {
                      "$ref": "#/components/schemas/User"
                    }
                  }
                }
              }
            }
          },
          "401": {
            "description": "Unauthorized"
          },
          "500": {
            "description": "Internal server error"
          }
        }
      },
      "patch": {
        "tags": [
          "Users"
        ],
        "summary": "Update user profile",
        "description": "Update at least one field. Requires Origin matching CLIENT_URL.",
        "security": [
          {
            "cookieAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateProfileRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Profile updated successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "message": {
                      "type": "string",
                      "example": "Profile updated successfully"
                    },
                    "user": {
                      "$ref": "#/components/schemas/User"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid request data"
          },
          "401": {
            "description": "Unauthorized"
          },
          "500": {
            "description": "Internal server error"
          },
          "403": {
            "description": "Forbidden origin"
          },
          "409": {
            "description": "Email already exists"
          }
        }
      }
    },
    "/api/users/password": {
      "patch": {
        "tags": [
          "Users"
        ],
        "summary": "Change password",
        "description": "Current password must be correct. New password must differ from current password and match confirmation. Requires Origin matching CLIENT_URL.",
        "security": [
          {
            "cookieAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/ChangePasswordRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Password changed successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "message": {
                      "type": "string",
                      "example": "Password changed successfully"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid request data"
          },
          "401": {
            "description": "Unauthorized"
          },
          "500": {
            "description": "Internal server error"
          },
          "403": {
            "description": "Forbidden origin"
          },
          "409": {
            "description": "Password change conflict"
          }
        }
      }
    },
    "/api/users/daily-norm": {
      "patch": {
        "tags": [
          "Users"
        ],
        "summary": "Update daily water norm",
        "description": "Daily norm in milliliters; activity in hours. Requires Origin matching CLIENT_URL.",
        "security": [
          {
            "cookieAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateDailyNormRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Daily water norm updated successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "message": {
                      "type": "string",
                      "example": "Daily water norm updated successfully"
                    },
                    "user": {
                      "$ref": "#/components/schemas/User"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid request data"
          },
          "401": {
            "description": "Unauthorized"
          },
          "500": {
            "description": "Internal server error"
          },
          "403": {
            "description": "Forbidden origin"
          }
        }
      }
    },
    "/api/users/avatar": {
      "patch": {
        "tags": [
          "Users"
        ],
        "summary": "Upload or replace avatar",
        "description": "Upload one JPEG, PNG or WebP file up to 5 MB. Image is optimized to 256 × 256 WebP. Requires Origin matching CLIENT_URL.",
        "security": [
          {
            "cookieAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "multipart/form-data": {
              "schema": {
                "$ref": "#/components/schemas/AvatarRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Avatar updated successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "message": {
                      "type": "string",
                      "example": "Avatar updated successfully"
                    },
                    "user": {
                      "$ref": "#/components/schemas/User"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid request data"
          },
          "401": {
            "description": "Unauthorized"
          },
          "500": {
            "description": "Internal server error"
          },
          "403": {
            "description": "Forbidden origin"
          },
          "409": {
            "description": "Avatar update conflict"
          },
          "502": {
            "description": "Cloudinary upload failed"
          }
        }
      }
    },
    "/api/water-records": {
      post: {
        tags: ["Water Records"],
        summary: "Create a water consumption record",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/WaterRecordRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Water record created successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: { type: "string" },
                    waterRecord: {
                      $ref: "#/components/schemas/WaterRecord",
                    },
                  },
                },
              },
            },
          },
          "400": { description: "Invalid water record data" },
          "401": { description: "Unauthorized" },
          "403": { description: "Forbidden origin" },
          "500": { description: "Internal server error" },
        },
      },

      get: {
        tags: ["Water Records"],
        summary: "Get water consumption history",
        description: "Returns records ordered by consumption time, newest first.",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": {
            description: "Water records retrieved successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    waterRecords: {
                      type: "array",
                      items: {
                        $ref: "#/components/schemas/WaterRecord",
                      },
                    },
                  },
                },
              },
            },
          },
          "401": { description: "Unauthorized" },
          "500": { description: "Internal server error" },
        },
      },
    },

    "/api/water-records/today": {
      get: {
        tags: ["Water Records"],
        summary: "Get total water consumption for today",
        description: "Calculates today's water consumption in UTC using consumedAt.",
        security: [{ cookieAuth: [] }],
        responses: {
          "200": {
            description: "Daily water total retrieved successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    date: {
                      type: "string",
                      format: "date",
                      example: "2026-11-22",
                    },
                    totalAmount: {
                      type: "integer",
                      minimum: 0,
                      example: 550,
                    },
                  },
                },
              },
            },
          },
          "401": { description: "Unauthorized" },
          "500": { description: "Internal server error" },
        },
      },
    },

    "/api/water-records/{id}": {
      patch: {
        tags: ["Water Records"],
        summary: "Update a water consumption record",
        description: "Only the record owner can update the amount, consumption time, or both.",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Water record ID",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateWaterRecordRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Water record updated successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: { type: "string" },
                    waterRecord: {
                      $ref: "#/components/schemas/WaterRecord",
                    },
                  },
                },
              },
            },
          },
          "400": { description: "Invalid request data" },
          "401": { description: "Unauthorized" },
          "403": { description: "Forbidden origin" },
          "404": { description: "Water record not found" },
          "500": { description: "Internal server error" },
        },
      },

      delete: {
        tags: ["Water Records"],
        summary: "Delete a water consumption record",
        description: "Only the record owner can delete the record.",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Water record ID",
            schema: {
              type: "string",
              format: "uuid",
            },
          },
        ],
        responses: {
          "200": {
            description: "Water record deleted successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: {
                      type: "string",
                      example: "Water record deleted successfully",
                    },
                  },
                },
              },
            },
          },
          "401": { description: "Unauthorized" },
          "403": { description: "Forbidden origin" },
          "404": { description: "Water record not found" },
          "500": { description: "Internal server error" },
        },
      },
    },
  },
};

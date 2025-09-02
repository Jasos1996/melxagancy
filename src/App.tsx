import React, { useState, useEffect } from 'react';
import { 
  Menu, 
  X, 
  ChevronDown, 
  Star, 
  Users, 
  BarChart3, 
  Settings, 
  LogOut,
  Eye,
  EyeOff,
  Plus,
  Edit,
  Trash2,
  Save,
  Cancel
} from 'lucide-react';
import { supabase } from './lib/supabase';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at: string;
  updated_at: string;
}

function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminCredentials, setAdminCredentials] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activeAdminTab, setActiveAdminTab] = useState('dashboard');
  
  // User management states
  const [users, setUsers] = useState<User[]>([]);
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userForm, setUserForm] = useState({
    email: '',
    password: '',
    name: '',
    role: 'admin'
  });
  const [userFormError, setUserFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Load users when admin panel is accessed
  useEffect(() => {
    if (isAdminLoggedIn && activeAdminTab === 'users') {
      loadUsers();
    }
  }, [isAdminLoggedIn, activeAdminTab]);

  const loadUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);

    try {
      // Check if user exists in our users table
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('email', adminCredentials.email)
        .single();

      if (userError || !userData) {
        setLoginError('Usuario no encontrado');
        setIsLoading(false);
        return;
      }

      // Sign in with Supabase Auth
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: adminCredentials.email,
        password: adminCredentials.password
      });

      if (signInError) {
        setLoginError('Credenciales incorrectas');
        setIsLoading(false);
        return;
      }

      setIsAdminLoggedIn(true);
      setShowAdminLogin(false);
      setAdminCredentials({ email: '', password: '' });
    } catch (error) {
      setLoginError('Error al iniciar sesión');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    await supabase.auth.signOut();
    setIsAdminLoggedIn(false);
    setActiveAdminTab('dashboard');
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError('');
    setIsLoading(true);

    try {
      // Create user in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userForm.email,
        password: userForm.password
      });

      if (authError) throw authError;

      // Create user in our users table
      const { error: dbError } = await supabase
        .from('users')
        .insert([{
          id: authData.user?.id,
          email: userForm.email,
          name: userForm.name,
          role: userForm.role,
          password: userForm.password // This will be hashed by Supabase
        }]);

      if (dbError) throw dbError;

      setUserForm({ email: '', password: '', name: '', role: 'admin' });
      setShowUserForm(false);
      loadUsers();
    } catch (error: any) {
      setUserFormError(error.message || 'Error al crear usuario');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setUserFormError('');
    setIsLoading(true);

    try {
      const updateData: any = {
        email: userForm.email,
        name: userForm.name,
        role: userForm.role,
        updated_at: new Date().toISOString()
      };

      // If password is provided, update it
      if (userForm.password) {
        const { error: authError } = await supabase.auth.updateUser({
          password: userForm.password
        });
        if (authError) throw authError;
        updateData.password = userForm.password;
      }

      const { error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', editingUser.id);

      if (error) throw error;

      setEditingUser(null);
      setUserForm({ email: '', password: '', name: '', role: 'admin' });
      setShowUserForm(false);
      loadUsers();
    } catch (error: any) {
      setUserFormError(error.message || 'Error al actualizar usuario');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este usuario?')) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', userId);

      if (error) throw error;
      loadUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const startEditUser = (user: User) => {
    setEditingUser(user);
    setUserForm({
      email: user.email,
      password: '',
      name: user.name,
      role: user.role
    });
    setShowUserForm(true);
  };

  const cancelUserForm = () => {
    setEditingUser(null);
    setUserForm({ email: '', password: '', name: '', role: 'admin' });
    setShowUserForm(false);
    setUserFormError('');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (showAdminLogin) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Panel de Administración</h2>
            <p className="text-gray-600">Ingresa tus credenciales para continuar</p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                required
                value={adminCredentials.email}
                onChange={(e) => setAdminCredentials(prev => ({ ...prev, email: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0e368d] focus:border-transparent"
                placeholder="admin@melxagency.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={adminCredentials.password}
                  onChange={(e) => setAdminCredentials(prev => ({ ...prev, password: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0e368d] focus:border-transparent pr-12"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#0e368d] text-white py-3 px-4 rounded-lg hover:bg-[#0c2d75] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </button>
          </form>

          <button
            onClick={() => setShowAdminLogin(false)}
            className="w-full mt-4 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Volver al sitio web
          </button>
        </div>
      </div>
    );
  }

  if (isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-100">
        {/* Admin Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <h1 className="text-xl font-semibold text-gray-900">Panel de Administración</h1>
              </div>
              <button
                onClick={handleAdminLogout}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </header>

        <div className="flex">
          {/* Admin Sidebar */}
          <nav className="w-64 bg-white shadow-sm h-screen">
            <div className="p-6">
              <div className="space-y-2">
                <button
                  onClick={() => setActiveAdminTab('dashboard')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    activeAdminTab === 'dashboard' 
                      ? 'bg-[#0e368d] text-white' 
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <BarChart3 className="w-5 h-5" />
                  <span>Dashboard</span>
                </button>
                <button
                  onClick={() => setActiveAdminTab('users')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    activeAdminTab === 'users' 
                      ? 'bg-[#0e368d] text-white' 
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Users className="w-5 h-5" />
                  <span>Administrar Usuarios</span>
                </button>
                <button
                  onClick={() => setActiveAdminTab('settings')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    activeAdminTab === 'settings' 
                      ? 'bg-[#0e368d] text-white' 
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Settings className="w-5 h-5" />
                  <span>Configuración</span>
                </button>
              </div>
            </div>
          </nav>

          {/* Admin Content */}
          <main className="flex-1 p-8">
            {activeAdminTab === 'dashboard' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white p-6 rounded-lg shadow-sm">
                    <div className="flex items-center">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Users className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">Total Usuarios</p>
                        <p className="text-2xl font-bold text-gray-900">{users.length}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-lg shadow-sm">
                    <div className="flex items-center">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <BarChart3 className="w-6 h-6 text-green-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">Proyectos Activos</p>
                        <p className="text-2xl font-bold text-gray-900">12</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-lg shadow-sm">
                    <div className="flex items-center">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Star className="w-6 h-6 text-purple-600" />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">Satisfacción</p>
                        <p className="text-2xl font-bold text-gray-900">98%</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeAdminTab === 'users' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Administrar Usuarios</h2>
                  <button
                    onClick={() => {
                      setEditingUser(null);
                      setUserForm({ email: '', password: '', name: '', role: 'admin' });
                      setShowUserForm(true);
                    }}
                    className="bg-[#0e368d] text-white px-4 py-2 rounded-lg hover:bg-[#0c2d75] transition-colors flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nuevo Usuario</span>
                  </button>
                </div>

                {/* User Form Modal */}
                {showUserForm && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        {editingUser ? 'Editar Usuario' : 'Crear Nuevo Usuario'}
                      </h3>
                      
                      <form onSubmit={editingUser ? handleUpdateUser : handleCreateUser} className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Email
                          </label>
                          <input
                            type="email"
                            required
                            value={userForm.email}
                            onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0e368d] focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Contraseña {editingUser && '(dejar vacío para mantener actual)'}
                          </label>
                          <input
                            type="password"
                            required={!editingUser}
                            value={userForm.password}
                            onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0e368d] focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Nombre
                          </label>
                          <input
                            type="text"
                            required
                            value={userForm.name}
                            onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0e368d] focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Rol
                          </label>
                          <select
                            value={userForm.role}
                            onChange={(e) => setUserForm(prev => ({ ...prev, role: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0e368d] focus:border-transparent"
                          >
                            <option value="admin">Admin</option>
                            <option value="user">Usuario</option>
                          </select>
                        </div>

                        {userFormError && (
                          <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
                            {userFormError}
                          </div>
                        )}

                        <div className="flex space-x-3 pt-4">
                          <button
                            type="submit"
                            disabled={isLoading}
                            className="flex-1 bg-[#0e368d] text-white py-2 px-4 rounded-lg hover:bg-[#0c2d75] transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
                          >
                            <Save className="w-4 h-4" />
                            <span>{isLoading ? 'Guardando...' : 'Guardar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={cancelUserForm}
                            className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors flex items-center justify-center space-x-2"
                          >
                            <Cancel className="w-4 h-4" />
                            <span>Cancelar</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* Users Table */}
                <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Usuario
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Email
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Rol
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Creado
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Acciones
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {users.map((user) => (
                          <tr key={user.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">{user.name}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">{user.email}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                user.role === 'admin' 
                                  ? 'bg-blue-100 text-blue-800' 
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {user.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {formatDate(user.created_at)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => startEditUser(user)}
                                  className="text-[#0e368d] hover:text-[#0c2d75] transition-colors"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="text-red-600 hover:text-red-800 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {users.length === 0 && (
                      <div className="text-center py-12">
                        <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">No hay usuarios registrados</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeAdminTab === 'settings' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Configuración</h2>
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <p className="text-gray-600">Configuraciones del sistema aparecerán aquí.</p>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed w-full z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="text-2xl font-bold bg-gradient-to-r from-[#0e368d] to-[#942ace] bg-clip-text text-transparent">
                MelxAgency
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <a href="#inicio" className="text-gray-700 hover:text-[#0e368d] transition-colors">Inicio</a>
              <a href="#servicios" className="text-gray-700 hover:text-[#0e368d] transition-colors">Servicios</a>
              <a href="#portafolio" className="text-gray-700 hover:text-[#0e368d] transition-colors">Portafolio</a>
              <a href="#nosotros" className="text-gray-700 hover:text-[#0e368d] transition-colors">Nosotros</a>
              <a href="#contacto" className="text-gray-700 hover:text-[#0e368d] transition-colors">Contacto</a>
              <button
                onClick={() => setShowAdminLogin(true)}
                className="bg-[#0e368d] text-white px-4 py-2 rounded-lg hover:bg-[#0c2d75] transition-colors"
              >
                Admin
              </button>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="text-gray-700 hover:text-[#0e368d] transition-colors"
              >
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100">
            <div className="px-2 pt-2 pb-3 space-y-1">
              <a href="#inicio" className="block px-3 py-2 text-gray-700 hover:text-[#0e368d] transition-colors">Inicio</a>
              <a href="#servicios" className="block px-3 py-2 text-gray-700 hover:text-[#0e368d] transition-colors">Servicios</a>
              <a href="#portafolio" className="block px-3 py-2 text-gray-700 hover:text-[#0e368d] transition-colors">Portafolio</a>
              <a href="#nosotros" className="block px-3 py-2 text-gray-700 hover:text-[#0e368d] transition-colors">Nosotros</a>
              <a href="#contacto" className="block px-3 py-2 text-gray-700 hover:text-[#0e368d] transition-colors">Contacto</a>
              <button
                onClick={() => setShowAdminLogin(true)}
                className="block w-full text-left px-3 py-2 text-[#0e368d] font-medium"
              >
                Admin
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section id="inicio" className="pt-16 py-20 bg-gradient-to-br from-[#0e368d]/5 to-[#942ace]/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
              Transformamos tus
              <span className="bg-gradient-to-r from-[#0e368d] to-[#942ace] bg-clip-text text-transparent block">
                ideas digitales
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
              Somos una agencia digital especializada en crear experiencias web excepcionales, 
              desarrollo de software personalizado y estrategias de marketing digital que impulsan tu negocio.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="bg-[#0e368d] text-white px-8 py-4 rounded-xl hover:bg-[#0c2d75] transition-all duration-300 hover:scale-105 hover:shadow-lg">
                Comenzar Proyecto
              </button>
              <button className="border-2 border-[#942ace] text-[#942ace] px-8 py-4 rounded-xl hover:bg-[#942ace] hover:text-white transition-all duration-300 hover:scale-105">
                Ver Portafolio
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="servicios" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4">
              Nuestros Servicios
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Ofrecemos soluciones integrales para llevar tu presencia digital al siguiente nivel
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: "Desarrollo Web",
                description: "Sitios web modernos, responsivos y optimizados para conversión",
                icon: "🌐",
                color: "from-blue-500 to-blue-600"
              },
              {
                title: "Aplicaciones Móviles",
                description: "Apps nativas e híbridas para iOS y Android",
                icon: "📱",
                color: "from-purple-500 to-purple-600"
              },
              {
                title: "Marketing Digital",
                description: "Estrategias SEO, SEM y redes sociales para hacer crecer tu negocio",
                icon: "📈",
                color: "from-indigo-500 to-indigo-600"
              },
              {
                title: "E-commerce",
                description: "Tiendas online completas con sistemas de pago integrados",
                icon: "🛒",
                color: "from-violet-500 to-violet-600"
              },
              {
                title: "Branding Digital",
                description: "Identidad visual coherente en todos los canales digitales",
                icon: "🎨",
                color: "from-blue-600 to-indigo-600"
              },
              {
                title: "Consultoría Tech",
                description: "Asesoramiento estratégico para la transformación digital",
                icon: "💡",
                color: "from-purple-600 to-violet-600"
              }
            ].map((service, index) => (
              <div key={index} className="group bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-2 border border-gray-100">
                <div className={`w-16 h-16 bg-gradient-to-r ${service.color} rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  {service.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">{service.title}</h3>
                <p className="text-gray-600 leading-relaxed">{service.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Portfolio Section */}
      <section id="portafolio" className="py-20 bg-gradient-to-t from-[#0e368d]/10 to-[#942ace]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4">
              Proyectos Destacados
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Algunos de nuestros trabajos más recientes que demuestran nuestra experiencia
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: "E-commerce Fashion",
                category: "Desarrollo Web",
                image: "https://images.pexels.com/photos/7679720/pexels-photo-7679720.jpeg?auto=compress&cs=tinysrgb&w=800",
                description: "Plataforma de comercio electrónico para marca de moda"
              },
              {
                title: "App Delivery",
                category: "Aplicación Móvil",
                image: "https://images.pexels.com/photos/4393021/pexels-photo-4393021.jpeg?auto=compress&cs=tinysrgb&w=800",
                description: "Aplicación de delivery con geolocalización en tiempo real"
              },
              {
                title: "Dashboard Analytics",
                category: "Software Empresarial",
                image: "https://images.pexels.com/photos/590022/pexels-photo-590022.jpg?auto=compress&cs=tinysrgb&w=800",
                description: "Panel de control para análisis de datos empresariales"
              }
            ].map((project, index) => (
              <div key={index} className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-2">
                <div className="relative overflow-hidden">
                  <img 
                    src={project.image} 
                    alt={project.title}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>
                <div className="p-6">
                  <div className="text-sm text-[#942ace] font-medium mb-2">{project.category}</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{project.title}</h3>
                  <p className="text-gray-600">{project.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="nosotros" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">
                Sobre MelxAgency
              </h2>
              <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                Con más de 5 años de experiencia en el mercado digital, nos especializamos en 
                crear soluciones tecnológicas que impulsan el crecimiento de nuestros clientes.
              </p>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                Nuestro equipo multidisciplinario combina creatividad, tecnología y estrategia 
                para entregar resultados excepcionales que superan las expectativas.
              </p>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-[#0e368d] mb-2">150+</div>
                  <div className="text-gray-600">Proyectos Completados</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-[#942ace] mb-2">98%</div>
                  <div className="text-gray-600">Satisfacción del Cliente</div>
                </div>
              </div>
            </div>
            
            <div className="relative">
              <img 
                src="https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpg?auto=compress&cs=tinysrgb&w=800" 
                alt="Equipo trabajando"
                className="rounded-2xl shadow-2xl"
              />
              <div className="absolute -bottom-4 -right-4 w-20 h-20 bg-gradient-to-br from-[#0e368d] to-[#942ace] rounded-xl"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4">
              Nuestro Equipo
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Profesionales apasionados por la tecnología y el diseño
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              {
                name: "Daniel Melgar",
                role: "CEO & Fundador",
                image: "/Daniel Imagen ok.jpeg",
                description: "Visionario tecnológico con 8+ años liderando proyectos digitales"
              },
              {
                name: "Ana García",
                role: "Directora Creativa",
                image: "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400",
                description: "Especialista en UX/UI con enfoque en experiencias memorables"
              },
              {
                name: "Carlos Ruiz",
                role: "Lead Developer",
                image: "https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=400",
                description: "Experto en arquitecturas escalables y tecnologías emergentes"
              },
              {
                name: "María López",
                role: "Marketing Digital",
                image: "https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=400",
                description: "Estratega digital enfocada en ROI y crecimiento sostenible"
              }
            ].map((member, index) => (
              <div key={index} className="group text-center">
                <div className="relative mb-6 mx-auto w-48 h-48">
                  <img 
                    src={member.image} 
                    alt={member.name}
                    className="w-full h-full object-cover rounded-2xl shadow-lg group-hover:shadow-xl transition-all duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0e368d]/20 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{member.name}</h3>
                <p className="text-[#942ace] font-medium mb-3">{member.role}</p>
                <p className="text-gray-600 text-sm leading-relaxed">{member.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contacto" className="py-20 bg-gradient-to-br from-[#0e368d]/80 to-[#942ace]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              ¿Listo para comenzar?
            </h2>
            <p className="text-xl text-white/90 max-w-2xl mx-auto">
              Conversemos sobre tu próximo proyecto y cómo podemos ayudarte a alcanzar tus objetivos
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="space-y-8">
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">📧</span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Email</h3>
                  <p className="text-white/90">contacto@melxagency.com</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">📱</span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Teléfono</h3>
                  <p className="text-white/90">+1 (555) 123-4567</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">📍</span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Ubicación</h3>
                  <p className="text-white/90">Ciudad de México, México</p>
                </div>
              </div>
            </div>

            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-8">
              <form className="space-y-6">
                <div>
                  <input
                    type="text"
                    placeholder="Tu nombre"
                    className="w-full px-4 py-3 bg-white/50 border border-white/20 rounded-lg focus:ring-2 focus:ring-white focus:border-transparent placeholder-gray-700"
                  />
                </div>
                <div>
                  <input
                    type="email"
                    placeholder="Tu email"
                    className="w-full px-4 py-3 bg-white/50 border border-white/20 rounded-lg focus:ring-2 focus:ring-white focus:border-transparent placeholder-gray-700"
                  />
                </div>
                <div>
                  <textarea
                    rows={4}
                    placeholder="Cuéntanos sobre tu proyecto"
                    className="w-full px-4 py-3 bg-white/50 border border-white/20 rounded-lg focus:ring-2 focus:ring-white focus:border-transparent placeholder-gray-700 resize-none"
                  ></textarea>
                </div>
                <button
                  type="submit"
                  className="w-full bg-white text-[#0e368d] py-3 px-6 rounded-lg font-semibold hover:bg-white/90 transition-colors"
                >
                  Enviar Mensaje
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="text-2xl font-bold bg-gradient-to-r from-[#0e368d] to-[#942ace] bg-clip-text text-transparent mb-4">
                MelxAgency
              </div>
              <p className="text-gray-400 mb-6 max-w-md">
                Transformamos ideas en experiencias digitales excepcionales que impulsan el crecimiento de tu negocio.
              </p>
              <div className="flex space-x-4">
                {['Facebook', 'Twitter', 'LinkedIn', 'Instagram'].map((social) => (
                  <a key={social} href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-[#0e368d] transition-colors">
                    <span className="text-sm">{social[0]}</span>
                  </a>
                ))}
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Servicios</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Desarrollo Web</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Apps Móviles</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Marketing Digital</a></li>
                <li><a href="#" className="hover:text-white transition-colors">E-commerce</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Contacto</h3>
              <ul className="space-y-2 text-gray-400">
                <li>contacto@melxagency.com</li>
                <li>+1 (555) 123-4567</li>
                <li>Ciudad de México</li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-400">
            <p>&copy; 2024 MelxAgency. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
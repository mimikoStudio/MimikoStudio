import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ManagedUser {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'customer';
  created_at: string;
}

const PAGE_SIZE = 10;

export default function UsersManager() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: queryError } = await supabase
        .from('profiles')
        .select('id,email,full_name,role,created_at')
        .order('created_at', { ascending: false });
      if (queryError) throw queryError;
      setUsers((data || []).map((user) => ({
        ...user,
        role: user.role === 'admin' ? 'admin' : 'customer',
      })));
    } catch (queryError) {
      setError(queryError instanceof Error ? queryError.message : 'Unable to load user accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => (
      user.email.toLowerCase().includes(query)
      || user.full_name.toLowerCase().includes(query)
    ));
  }, [users, search]);
  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const pageUsers = filteredUsers.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const updateRole = async (user: ManagedUser, role: ManagedUser['role']) => {
    setSavingUserId(user.id);
    setError('');
    setNotice('');
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role })
        .eq('id', user.id);
      if (updateError) throw updateError;
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, role } : item));
      setNotice(`Updated access for ${user.email}.`);
    } catch (updateError) {
      setError(`Unable to update ${user.email}: ${updateError instanceof Error ? updateError.message : 'Unknown error.'}`);
    } finally {
      setSavingUserId('');
    }
  };

  return (
    <section className="admin-users" aria-labelledby="admin-users-title">
      <header className="admin-users__header">
        <div>
          <p className="admin-users__eyebrow">Studio access</p>
          <h1 id="admin-users-title">User roles</h1>
          <p>Review customer accounts and manage administrator access.</p>
        </div>
        <label className="admin-users__search">
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">Search users</span>
          <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Search name or email" />
        </label>
      </header>

      {error && <p className="admin-users__message is-error" role="alert">{error}</p>}
      {notice && <p className="admin-users__message" role="status">{notice}</p>}
      {loading ? (
        <div className="flex justify-center py-12" role="status" aria-label="Loading users"><div className="spinner-luxury" /></div>
      ) : (
        <>
          <div className="admin-users__table-wrap">
            <table className="admin-users__table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th></tr>
              </thead>
              <tbody>
                {pageUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.full_name || '—'}</td>
                    <td>{user.email}</td>
                    <td>{new Date(user.created_at).toLocaleDateString()}</td>
                    <td>
                      <label>
                        <span className="sr-only">Role for {user.email}</span>
                        <select
                          value={user.role}
                          disabled={savingUserId === user.id}
                          onChange={(event) => void updateRole(user, event.target.value as ManagedUser['role'])}
                        >
                          <option value="customer">Customer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </label>
                    </td>
                  </tr>
                ))}
                {pageUsers.length === 0 && <tr><td colSpan={4}>No matching accounts.</td></tr>}
              </tbody>
            </table>
          </div>
          <footer className="admin-users__pagination">
            <span>{filteredUsers.length} accounts</span>
            <div>
              <button type="button" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button>
              <span>Page {page + 1} of {pageCount}</span>
              <button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}>Next</button>
            </div>
          </footer>
        </>
      )}
    </section>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function Landing() {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async () => {
    setLoading(true);
    setError(null);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert('Account created! Please sign in.');
        setMode('signin');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.session) {
          window.location.href = '/dashboard';
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{display:'flex',minHeight:'100vh'}}>
      <div style={{flex:1,background:'#6366f1',display:'flex',alignItems:'center',justifyContent:'center',padding:'40px'}}>
        <div style={{color:'white'}}>
          <h1 style={{fontSize:'48px',fontWeight:'bold'}}>SplitEasy</h1>
          <p style={{fontSize:'20px',opacity:0.8}}>Shared expenses, simplified.</p>
        </div>
      </div>
      <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:'40px'}}>
        <div style={{width:'100%',maxWidth:'400px'}}>
          <h2 style={{marginBottom:'24px'}}>{mode === 'signin' ? 'Welcome back' : 'Create account'}</h2>
          <div style={{display:'flex',marginBottom:'24px',gap:'8px'}}>
            <button onClick={() => setMode('signin')} style={{flex:1,padding:'10px',background:mode==='signin'?'#6366f1':'#f3f4f6',color:mode==='signin'?'white':'black',border:'none',borderRadius:'8px',cursor:'pointer'}}>Sign In</button>
            <button onClick={() => setMode('signup')} style={{flex:1,padding:'10px',background:mode==='signup'?'#6366f1':'#f3f4f6',color:mode==='signup'?'white':'black',border:'none',borderRadius:'8px',cursor:'pointer'}}>Sign Up</button>
          </div>
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={{width:'100%',padding:'12px',marginBottom:'12px',border:'1px solid #e5e7eb',borderRadius:'8px',boxSizing:'border-box'}} />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} style={{width:'100%',padding:'12px',marginBottom:'16px',border:'1px solid #e5e7eb',borderRadius:'8px',boxSizing:'border-box'}} />
          {error && <p style={{color:'red',marginBottom:'12px'}}>{error}</p>}
          <button onClick={handleAuth} disabled={loading} style={{width:'100%',padding:'12px',background:'#6366f1',color:'white',border:'none',borderRadius:'8px',cursor:'pointer',fontSize:'16px',marginBottom:'12px'}}>
            {loading ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
          <button onClick={async () => {
            await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/dashboard' }});
          }} style={{width:'100%',padding:'12px',background:'white',color:'#333',border:'1px solid #e5e7eb',borderRadius:'8px',cursor:'pointer',fontSize:'16px'}}>
            Sign in with Google
          </button>
        </div>
      </div>
    </div>
  );
}
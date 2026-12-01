import PropTypes from 'prop-types'
import './Navbar.css'
import { assets } from '../../assets/assets'

const Navbar = ({ onLogout }) => {
    return (
        <div className='navbar'>
            <img className='logo' src={assets.logo} alt="" />
            <div className="navbar-actions">
                <button type="button" className="navbar-logout" onClick={onLogout}>Sign out</button>
                <img className='profile' src={assets.profile_image} alt="" />
            </div>
        </div>
    )
}

Navbar.propTypes = {
    onLogout: PropTypes.func.isRequired,
}

export default Navbar
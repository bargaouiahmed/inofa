package com.aistylist.aistylist.jpa.repoes;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.aistylist.aistylist.jpa.models.UserJpa;

public interface  UserJpaRepo extends JpaRepository<UserJpa,Long> {


    //get users by their credentials
    Optional<UserJpa> findByUsername(String username);
    Optional<UserJpa> findById(long id);
    Optional<UserJpa> findByEmail(String email);


    //delete users by their credentials
    void deleteById(long id);
    void deleteByUsername(String username);
    void deleteByEmail(String email);

    //verify whether or not a user exists by his unique credentials
    boolean existsById(long id);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);

    //list all non active users(helpful for scheduled deletion)
    List<UserJpa> findByIsActive(boolean isActive);

}
